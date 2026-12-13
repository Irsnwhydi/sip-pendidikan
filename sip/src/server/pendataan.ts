import { createHmac, timingSafeEqual } from "node:crypto";
import type { PoolClient } from "pg";
import { cleanInput, computeProgress, getPath, pendataanSchema, sumCond } from "@/lib/pendataan-schema";
import type { AdminAction, FormDetail, FormEvent, FormSummary, PendataanStatus, PublicFormView, SchoolSnapshot } from "@/types/pendataan";
import type { SessionUser } from "@/types";
import { EMPTY_FASILITAS, invalidateBootstrap } from "./data";
import { query, tx } from "./db";
import { ApiError } from "./http";
import { getSecret } from "./secret";

type Row = Record<string, unknown>;
const iso = (v: unknown): string | null => (v ? new Date(v as string | Date).toISOString() : null);
const addDays = (base: Date, days: number) => new Date(base.getTime() + days * 86_400_000);

/* ---------- Token ---------- */
/** Token = HMAC-SHA256(rahasia server, id formulir | id sekolah | versi). Terikat identitas sekolah, tidak dapat ditebak, dan dapat dicabut dengan menaikkan versi. */
export function makeToken(formId: string, schoolId: string, version: number): string {
  return createHmac("sha256", getSecret()).update(`form:${formId}|${schoolId}|${version}`).digest("base64url");
}
export const linkPath = (formId: string, schoolId: string, version: number) => `/formulir/${formId.replace(/-/g, "")}.${makeToken(formId, schoolId, version)}`;

const FORM_SQL = `select f.*, s.nama, s.npsn, s.jenjang, s.status as school_status, s.alamat, s.kecamatan, s.kelurahan, s.kepala_sekolah, s.akreditasi
  from pendataan_forms f join schools s on s.id = f.school_id`;

async function formByToken(param: string): Promise<Row> {
  const [idPart, token = ""] = param.split(".");
  const ok = /^[0-9a-f]{32}$/i.test(idPart ?? "");
  const id = ok ? idPart.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5") : "00000000-0000-0000-0000-000000000000";
  const row = (await query<Row>(`${FORM_SQL} where f.id = $1`, [id]))[0];
  const expected = row ? makeToken(String(row.id), String(row.school_id), Number(row.token_version)) : makeToken("x", "x", 0);
  const a = Buffer.from(token), b = Buffer.from(expected);
  if (!row || a.length !== b.length || !timingSafeEqual(a, b)) throw new ApiError(404, "Link formulir tidak valid atau sudah tidak berlaku.");
  return row;
}

async function formById(id: string): Promise<Row> {
  const r = (await query<Row>(`${FORM_SQL} where f.id = $1`, [id]))[0];
  if (!r) throw new ApiError(404, "Formulir tidak ditemukan.");
  return r;
}

/* ---------- Pemetaan ---------- */
const snapshot = (r: Row): SchoolSnapshot => ({
  id: String(r.school_id), npsn: (r.npsn as string) ?? null, nama: String(r.nama), jenjang: r.jenjang as SchoolSnapshot["jenjang"], status: r.school_status as SchoolSnapshot["status"],
  alamat: String(r.alamat ?? ""), kecamatan: String(r.kecamatan), kelurahan: (r.kelurahan as string) ?? null, kepalaSekolah: String(r.kepala_sekolah ?? ""), akreditasi: r.akreditasi as SchoolSnapshot["akreditasi"],
});

function summary(r: Row): FormSummary {
  const school = snapshot(r);
  return {
    id: String(r.id), schoolId: String(r.school_id), npsn: school.npsn, schoolName: school.nama, school, status: r.status as PendataanStatus, progress: Number(r.progress),
    createdAt: iso(r.created_at)!, sentAt: iso(r.sent_at), sentVia: (r.sent_via as string) ?? null, expiresAt: iso(r.expires_at)!, expired: new Date(r.expires_at as Date).getTime() < Date.now(),
    openedAt: iso(r.opened_at), lastSavedAt: iso(r.last_saved_at), submittedAt: iso(r.submitted_at), verifiedAt: iso(r.verified_at),
    revisionNote: (r.revision_note as string) ?? null, revisionCount: Number(r.revision_count), contactWa: String(r.contact_wa), contactEmail: String(r.contact_email),
  };
}

async function log(c: PoolClient | null, formId: string, actor: FormEvent["actor"], type: string, detail: string): Promise<void> {
  const sql = "insert into pendataan_events (form_id, actor, type, detail) values ($1,$2,$3,$4)";
  if (c) await c.query(sql, [formId, actor, type, detail]); else await query(sql, [formId, actor, type, detail]);
}

/* ---------- Admin ---------- */
export async function listForms(): Promise<FormSummary[]> {
  return (await query<Row>(`${FORM_SQL} order by f.created_at desc`)).map(summary);
}

export async function listEvents(limit = 300): Promise<(FormEvent & { schoolName: string })[]> {
  const rows = await query<Row>("select e.*, s.nama from pendataan_events e join pendataan_forms f on f.id = e.form_id join schools s on s.id = f.school_id order by e.id desc limit $1", [limit]);
  return rows.map((r) => ({ id: Number(r.id), formId: String(r.form_id), at: iso(r.at)!, actor: r.actor as FormEvent["actor"], type: String(r.type), detail: String(r.detail), schoolName: String(r.nama) }));
}

export async function getDetail(id: string): Promise<FormDetail> {
  const [r, evRows] = await Promise.all([formById(id), query<Row>("select * from pendataan_events where form_id = $1 order by id desc", [id])]);
  const events = evRows.map((e) => ({
    id: Number(e.id), formId: id, at: iso(e.at)!, actor: e.actor as FormEvent["actor"], type: String(e.type), detail: String(e.detail),
  }));
  return { ...summary(r), linkPath: linkPath(id, String(r.school_id), Number(r.token_version)), draft: (r.draft_json as Record<string, unknown>) ?? null, submitted: (r.submitted_json as Record<string, unknown>) ?? null, events };
}

const isEmail = (s: string) => s === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const isPhone = (s: string) => s === "" || /^[0-9+\-\s()]{6,20}$/.test(s);

export async function createOrGetForm(input: { schoolId: string; days: number; wa: string; email: string }): Promise<FormDetail> {
  const { schoolId, days, wa, email } = input;
  if (!Number.isInteger(days) || days < 1 || days > 90) throw new ApiError(400, "Batas waktu harus 1–90 hari.");
  if (!isEmail(email) || !isPhone(wa)) throw new ApiError(400, "Kontak tidak valid.");
  const school = (await query<Row>("select id, nama, npsn from schools where id = $1", [schoolId]))[0];
  if (!school) throw new ApiError(404, "Sekolah tidak ditemukan.");
  const existing = (await query<Row>("select id from pendataan_forms where school_id = $1", [schoolId]))[0];
  if (existing) {
    await query("update pendataan_forms set contact_wa = coalesce(nullif($1,''), contact_wa), contact_email = coalesce(nullif($2,''), contact_email) where id = $3", [wa, email, existing.id]);
    return getDetail(String(existing.id));
  }
  const detail = `Formulir dibuat untuk ${school.nama}${school.npsn ? ` (NPSN ${school.npsn})` : ""}, batas ${days} hari.`;
  // Satu pernyataan atomik; ON CONFLICT mencegah formulir ganda bila admin menekan tombol dua kali.
  const created = await query<Row>(`with f as (insert into pendataan_forms (school_id, status, expires_at, contact_wa, contact_email) values ($1,'Belum Dikirim',$2,$3,$4)
      on conflict (school_id) do nothing returning id)
    insert into pendataan_events (form_id, actor, type, detail) select id, 'admin', 'dibuat', $5 from f returning form_id`, [schoolId, addDays(new Date(), days), wa, email, detail]);
  const id = created[0]?.form_id ?? (await query<Row>("select id from pendataan_forms where school_id = $1", [schoolId]))[0].id;
  return getDetail(String(id));
}

const VERIFIABLE: PendataanStatus[] = ["Sudah Dikirim", "Menunggu Verifikasi"];

const cond = (c: unknown) => { const g = (k: string) => Number(getPath(c, k)) || 0; return { baik: g("baik"), rusakRingan: g("rusakRingan"), rusakSedang: g("rusakSedang"), rusakBerat: g("rusakBerat"), rusakTotal: 0, jumlah: sumCond(c) }; };
const num = (d: unknown, p: string) => Number(getPath(d, p)) || 0;

/** Menerapkan data yang disetujui ke tabel schools dan school_year_data sehingga seluruh modul memakai data terbaru. */
async function applyApproved(c: PoolClient, schoolId: string, data: unknown): Promise<void> {
  const ta = ((await c.query("select data->>'tahunAjaranAktif' as ta from app_settings where id = 1")).rows[0]?.ta as string | undefined) ?? "2025/2026";
  const cur = (await c.query("select fasilitas from schools where id = $1 for update", [schoolId])).rows[0]?.fasilitas ?? {};
  const fas = { ...EMPTY_FASILITAS(), ...cur, ruangKelas: cond(getPath(data, "sarana.ruangKelas")), perpustakaan: cond(getPath(data, "sarana.perpustakaan")), laboratorium: cond(getPath(data, "sarana.laboratorium")), sanitasi: cond(getPath(data, "sarana.sanitasi")), meja: num(data, "sarana.mejaSiswa"), kursi: num(data, "sarana.kursiSiswa"), komputer: num(data, "sarana.komputer") };
  const akred = getPath(data, "identitas.akreditasi");
  const lat = getPath(data, "identitas.lat"), lng = getPath(data, "identitas.lng");
  try {
    await c.query(`update schools set npsn=$1, alamat=$2, kelurahan=$3, kode_pos=$4, kepala_sekolah=$5, tahun_berdiri=$6, akreditasi=$7, telepon=$8, email=$9,
      lat=$10, lng=$11, fasilitas=$12, pendataan_disetujui=now(), updated_at=now() where id=$13`,
    [getPath(data, "identitas.npsn"), getPath(data, "identitas.alamat"), getPath(data, "identitas.kelurahan"), getPath(data, "identitas.kodePos"), getPath(data, "identitas.kepalaSekolah"),
      num(data, "identitas.tahunBerdiri"), akred === "A" || akred === "B" || akred === "C" ? akred : "Belum", getPath(data, "identitas.telepon"), getPath(data, "identitas.email"),
      typeof lat === "number" ? lat : null, typeof lng === "number" ? lng : null, JSON.stringify(fas), schoolId]);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new ApiError(409, "NPSN dari sekolah sudah dipakai sekolah lain. Minta sekolah memperbaiki NPSN (Minta Perbaikan).");
    throw e;
  }
  const perKelas = ((getPath(data, "pesertaDidik.perKelas") as { kelas: string; laki: number; perempuan: number }[]) ?? []).map((k) => ({ kelas: String(k.kelas), laki: Number(k.laki) || 0, perempuan: Number(k.perempuan) || 0 }));
  const asn = num(data, "guru.pns") + num(data, "guru.pppk"), non = num(data, "guru.nonPns");
  await c.query(`insert into school_year_data (school_id, tahun_ajaran, per_kelas, jumlah_rombel, guru, guru_asn, guru_non_asn, sertifikasi, tendik, peserta_didik_baru, mutasi, putus_sekolah, disabilitas, sumber, updated_at)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'pendataan',now())
    on conflict (school_id, tahun_ajaran) do update set per_kelas=excluded.per_kelas, jumlah_rombel=excluded.jumlah_rombel, guru=excluded.guru, guru_asn=excluded.guru_asn, guru_non_asn=excluded.guru_non_asn,
      sertifikasi=excluded.sertifikasi, tendik=excluded.tendik, peserta_didik_baru=excluded.peserta_didik_baru, mutasi=excluded.mutasi, putus_sekolah=excluded.putus_sekolah, disabilitas=excluded.disabilitas, sumber='pendataan', updated_at=now()`,
  [schoolId, ta, JSON.stringify(perKelas), num(data, "rombel.jumlah"), asn + non, asn, non, num(data, "guru.sertifikasi"), num(data, "guru.tendik"), num(data, "pesertaDidik.baru"), num(data, "pesertaDidik.mutasi"), num(data, "pesertaDidik.putusSekolah"), num(data, "pesertaDidik.disabilitas")]);
}

export async function performAction(_user: SessionUser, id: string, a: AdminAction): Promise<FormDetail> {
  const r = await formById(id);
  await tx(async (c) => {
    // Kunci baris agar dua tindakan admin yang bersamaan tidak saling menimpa.
    const cur = (await c.query("select status, submitted_json, expires_at from pendataan_forms where id = $1 for update", [id])).rows[0] as Row;
    const status = cur.status as PendataanStatus;
    const set = (sql: string, ...p: unknown[]) => c.query(`update pendataan_forms set ${sql} where id = $${p.length + 1}`, [...p, id]);
    switch (a.action) {
      case "sent": {
        if (!["whatsapp", "email", "manual"].includes(a.via)) throw new ApiError(400, "Saluran pengiriman tidak valid.");
        await set("sent_at = now(), sent_via = $1, status = case when status = 'Belum Dikirim' then 'Menunggu Pengisian' else status end", a.via);
        const to = a.via === "whatsapp" ? r.contact_wa : a.via === "email" ? r.contact_email : "";
        await log(c, id, "admin", `dikirim_${a.via}`, `Link dikirim via ${a.via === "whatsapp" ? "WhatsApp" : a.via === "email" ? "email" : "cara manual"}${to ? ` ke ${to}` : ""}.`);
        break;
      }
      case "copied": await log(c, id, "admin", "link_disalin", "Link formulir disalin."); break;
      case "startVerify":
        if (status === "Menunggu Verifikasi") break;
        if (status !== "Sudah Dikirim") throw new ApiError(409, "Hanya data berstatus Sudah Dikirim yang dapat mulai diverifikasi.");
        await set("status = $1", "Menunggu Verifikasi"); await log(c, id, "admin", "verifikasi_mulai", "Pemeriksaan data dimulai."); break;
      case "approve":
        if (status === "Disetujui") break; // idempoten: klik ganda tidak menerapkan data dua kali
        if (!VERIFIABLE.includes(status) || !cur.submitted_json) throw new ApiError(409, "Data belum dikirim sekolah atau sudah diproses.");
        await applyApproved(c, String(r.school_id), cur.submitted_json);
        await set("status = $1, verified_at = now(), revision_note = NULL", "Disetujui");
        await log(c, id, "admin", "disetujui", `Data disetujui dan diterapkan ke data sekolah${a.catatan ? `: ${String(a.catatan).slice(0, 300)}` : "."}`); break;
      case "requestRevision": {
        if (status === "Perlu Perbaikan") throw new ApiError(409, "Permintaan perbaikan sudah dikirim.");
        if (!(VERIFIABLE.includes(status) || status === "Disetujui")) throw new ApiError(409, "Permintaan perbaikan hanya untuk data yang sudah dikirim.");
        const note = String(a.note ?? "").trim();
        if (note.length < 5 || note.length > 1000) throw new ApiError(400, "Catatan perbaikan 5–1000 karakter.");
        const days = Math.min(60, Math.max(1, Math.floor(a.extendDays ?? 7)));
        // opened_at dikosongkan agar pembukaan link berikutnya tercatat lagi di riwayat.
        await set("status = $1, revision_note = $2, revision_count = revision_count + 1, expires_at = $3, verified_at = NULL, opened_at = NULL", "Perlu Perbaikan", note, addDays(new Date(), days));
        await log(c, id, "admin", "perbaikan_diminta", `Perbaikan diminta (link sama berlaku ${days} hari): ${note}`); break;
      }
      case "extend": {
        const days = Math.floor(a.days);
        if (!(days >= 1 && days <= 90)) throw new ApiError(400, "Perpanjangan 1–90 hari.");
        const base = Math.max(Date.now(), new Date(cur.expires_at as Date).getTime());
        await set("expires_at = $1", addDays(new Date(base), days)); await log(c, id, "admin", "diperpanjang", `Batas waktu diperpanjang ${days} hari.`); break;
      }
      case "rotate": await set("token_version = token_version + 1"); await log(c, id, "admin", "link_diperbarui", "Link lama dicabut dan link baru dibuat."); break;
      case "updateContact":
        if (!isEmail(String(a.email)) || !isPhone(String(a.wa))) throw new ApiError(400, "Kontak tidak valid.");
        await set("contact_wa = $1, contact_email = $2", String(a.wa), String(a.email)); break;
      default: throw new ApiError(400, "Aksi tidak dikenal.");
    }
  });
  if (a.action === "approve") invalidateBootstrap(); // data sekolah berubah setelah persetujuan
  return getDetail(id);
}

/** Jumlah formulir per status (ringan; dipakai badge pada menu Pendataan Sekolah). */
export async function statusCounts(): Promise<Record<string, number>> {
  const rows = await query<{ status: string; n: number }>("select status, count(*)::int as n from pendataan_forms group by status");
  return Object.fromEntries(rows.map((r) => [r.status, r.n]));
}

/* ---------- Publik (sekolah, tanpa login) ---------- */
const EDITABLE = ["Belum Dikirim", "Menunggu Pengisian", "Sedang Diisi", "Perlu Perbaikan"];
const SUBMITTED = ["Sudah Dikirim", "Menunggu Verifikasi", "Disetujui"];

function lockInfo(r: Row): { locked: boolean; reason: string | null } {
  const s = r.status as PendataanStatus;
  if (s === "Sudah Dikirim" || s === "Menunggu Verifikasi") return { locked: true, reason: "Data sudah dikirim dan sedang diperiksa oleh Dinas. Anda akan dihubungi bila ada perbaikan." };
  if (s === "Disetujui") return { locked: true, reason: "Data Anda telah diverifikasi dan disetujui oleh Dinas. Terima kasih." };
  if (new Date(r.expires_at as Date).getTime() < Date.now()) return { locked: true, reason: "Batas waktu pengisian telah berakhir. Hubungi Dinas Pendidikan dan Kebudayaan Kota Pontianak untuk perpanjangan." };
  return { locked: false, reason: null };
}

function publicView(r: Row): PublicFormView {
  const l = lockInfo(r);
  const sum = summary(r);
  return {
    school: sum.school, status: sum.status, progress: sum.progress, expiresAt: sum.expiresAt, expired: sum.expired, locked: l.locked, lockReason: l.reason,
    revisionNote: sum.status === "Perlu Perbaikan" || sum.status === "Sedang Diisi" ? sum.revisionNote : null,
    submittedAt: sum.submittedAt, lastSavedAt: sum.lastSavedAt, data: (r.draft_json as Record<string, unknown>) ?? (r.submitted_json as Record<string, unknown>) ?? null,
  };
}

/** Membuka link: 1 query pada pembukaan berulang; tambahan 2 query hanya pada pembukaan pertama. */
export async function publicGet(param: string): Promise<PublicFormView> {
  const r = await formByToken(param);
  if (r.opened_at !== null) return publicView(r);
  const u = await query<Row>(`update pendataan_forms set opened_at = now(),
      sent_at = case when status = 'Belum Dikirim' then coalesce(sent_at, now()) else sent_at end,
      sent_via = case when status = 'Belum Dikirim' then coalesce(sent_via, 'manual') else sent_via end,
      status = case when status = 'Belum Dikirim' then 'Menunggu Pengisian' else status end
    where id = $1 and opened_at is null returning status, sent_at, opened_at`, [r.id]);
  if (u.length === 0) return publicView(r);
  await log(null, String(r.id), "sekolah", "dibuka", "Sekolah membuka link formulir.");
  return publicView({ ...r, ...u[0] });
}

function assertEditable(r: Row): void {
  const l = lockInfo(r);
  if (l.locked) throw new ApiError(423, l.reason ?? "Formulir terkunci.");
}

/** Menyimpan draft: 2 query (validasi token + simpan). Peristiwa riwayat hanya saat pengisian dimulai atau simpan manual. */
export async function publicSaveDraft(param: string, raw: unknown): Promise<PublicFormView> {
  const r = await formByToken(param);
  assertEditable(r);
  const body = (raw ?? {}) as { data?: unknown; manual?: unknown };
  const data = cleanInput(body.data);
  const progress = computeProgress(data, snapshot(r).jenjang);
  const u = await query<Row>(`update pendataan_forms set draft_json = $1, progress = $2, last_saved_at = now(), status = 'Sedang Diisi'
    where id = $3 and status = any($4) and expires_at > now() returning status, last_saved_at`, [JSON.stringify(data), progress, r.id, EDITABLE]);
  if (u.length === 0) throw new ApiError(423, "Formulir sudah dikirim atau terkunci; draft tidak disimpan.");
  const id = String(r.id);
  if (r.status !== "Sedang Diisi") await log(null, id, "sekolah", "pengisian_mulai", r.status === "Perlu Perbaikan" ? "Sekolah mulai memperbaiki data." : "Sekolah mulai mengisi formulir.");
  else if (body.manual === true) await log(null, id, "sekolah", "draft_disimpan", `Draft disimpan (progres ${progress}%).`);
  return publicView({ ...r, ...u[0], draft_json: data, progress });
}

/**
 * Mengirim data. Atomik dan idempoten: bila formulir sudah terkirim (klik ganda, percobaan ulang setelah timeout,
 * atau dua permintaan bersamaan), hasil yang sama dikembalikan dan tidak ada data atau riwayat ganda.
 */
export async function publicSubmit(param: string, raw: unknown): Promise<PublicFormView & { alreadySubmitted?: boolean }> {
  const r = await formByToken(param);
  if (SUBMITTED.includes(r.status as string) && r.submitted_at) return { ...publicView(r), alreadySubmitted: true };
  assertEditable(r);
  const parsed = pendataanSchema.safeParse(cleanInput((raw as { data?: unknown } | null)?.data));
  if (!parsed.success) throw new ApiError(422, "Data belum lengkap atau tidak valid.", parsed.error.issues.slice(0, 60).map((i) => ({ path: i.path.join("."), message: i.message })));
  const json = JSON.stringify(parsed.data);
  const done = await query<Row>(`with upd as (
      update pendataan_forms set submitted_json = $1, draft_json = $1, progress = 100, submitted_at = now(), last_saved_at = now(), status = 'Sudah Dikirim'
      where id = $2 and status = any($3) and expires_at > now() returning id, revision_count)
    insert into pendataan_events (form_id, actor, type, detail)
    select id, 'sekolah', 'dikirim_sekolah', case when revision_count > 0 then 'Data perbaikan ke-' || revision_count || ' dikirim.' else 'Data dikirim oleh sekolah.' end from upd returning form_id`, [json, r.id, EDITABLE]);
  if (done.length === 0) {
    // Permintaan lain sudah lebih dulu mengirim: anggap berhasil bila statusnya terkirim.
    const cur = (await query<Row>(`${FORM_SQL} where f.id = $1`, [r.id]))[0];
    if (cur && SUBMITTED.includes(cur.status as string)) return { ...publicView(cur), alreadySubmitted: true };
    throw new ApiError(423, "Formulir terkunci; data tidak dikirim.");
  }
  return publicView({ ...r, status: "Sudah Dikirim", progress: 100, submitted_at: new Date(), last_saved_at: new Date(), submitted_json: parsed.data, draft_json: parsed.data });
}
