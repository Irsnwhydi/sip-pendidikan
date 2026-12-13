"use client";

import { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Loader2, Lock, Plus, Save, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { LoadingPill } from "@/components/shared/PageSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { api, ApiClientError } from "@/lib/api";
import { formatDateTime, formatNumber } from "@/lib/format";
import { computeProgress, getPath, kelasByJenjang, setPath, sumCond, type Json } from "@/lib/pendataan-schema";
import type { PublicFormView } from "@/types/pendataan";

interface Ctx { data: Json; errors: Record<string, string>; disabled: boolean; set: (path: string, v: unknown) => void }
const FormCtx = createContext<Ctx>({ data: {}, errors: {}, disabled: false, set: () => undefined });

function initialData(v: PublicFormView): Json {
  const base: Json = v.data ? JSON.parse(JSON.stringify(v.data)) : {};
  let d = base;
  const def = (path: string, value: unknown) => { if (getPath(d, path) === undefined) d = setPath(d, path, value); };
  if (v.school.npsn) def("identitas.npsn", v.school.npsn);
  if (v.school.kelurahan) def("identitas.kelurahan", v.school.kelurahan);
  def("identitas.alamat", v.school.alamat); def("identitas.kepalaSekolah", v.school.kepalaSekolah); def("identitas.akreditasi", v.school.akreditasi);
  if (!Array.isArray(getPath(d, "pesertaDidik.perKelas"))) d = setPath(d, "pesertaDidik.perKelas", kelasByJenjang(v.school.jenjang).map((kelas) => ({ kelas, laki: "", perempuan: "" })));
  return d;
}

function FieldShell({ path, label, hint, children }: { path: string; label: string; hint?: string; children: React.ReactNode }) {
  const { errors } = useContext(FormCtx);
  const err = errors[path];
  return (
    <div className="space-y-1.5" data-field={path}>
      <Label htmlFor={path}>{label}</Label>
      {children}
      {hint && !err && <p className="text-xs text-muted-foreground">{hint}</p>}
      {err && <p role="alert" className="text-xs text-danger">{err}</p>}
    </div>
  );
}

function Txt({ path, label, hint, type = "text", maxLength }: { path: string; label: string; hint?: string; type?: string; maxLength?: number }) {
  const { data, errors, set, disabled } = useContext(FormCtx);
  return <FieldShell path={path} label={label} hint={hint}><Input id={path} type={type} maxLength={maxLength} disabled={disabled} aria-invalid={!!errors[path]} value={String(getPath(data, path) ?? "")} onChange={(e) => set(path, e.target.value)} /></FieldShell>;
}

function Num({ path, label, hint, compact }: { path: string; label: string; hint?: string; compact?: boolean }) {
  const { data, errors, set, disabled } = useContext(FormCtx);
  const v = getPath(data, path);
  return (
    <FieldShell path={path} label={label} hint={hint}>
      <Input id={path} type="number" inputMode="numeric" min={0} step={1} disabled={disabled} aria-invalid={!!errors[path]} className={compact ? "h-9" : undefined} value={typeof v === "number" ? v : ""}
        onChange={(e) => set(path, e.target.value === "" ? "" : Number(e.target.value))} />
    </FieldShell>
  );
}

function Dec({ path, label, hint }: { path: string; label: string; hint?: string }) {
  const { data, errors, set, disabled } = useContext(FormCtx);
  const v = getPath(data, path);
  return (
    <FieldShell path={path} label={label} hint={hint}>
      <Input id={path} type="number" inputMode="decimal" step="any" disabled={disabled} aria-invalid={!!errors[path]} value={typeof v === "number" ? v : ""} onChange={(e) => set(path, e.target.value === "" ? "" : Number(e.target.value))} />
    </FieldShell>
  );
}

function Sel({ path, label, options }: { path: string; label: string; options: { value: string; label: string }[] }) {
  const { data, errors, set, disabled } = useContext(FormCtx);
  return (
    <FieldShell path={path} label={label}>
      <NativeSelect id={path} disabled={disabled} aria-invalid={!!errors[path]} value={String(getPath(data, path) ?? "")} onChange={(e) => set(path, e.target.value)}>
        <option value="">Pilih...</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </NativeSelect>
    </FieldShell>
  );
}

function Yn({ path, label }: { path: string; label: string }) {
  const { data, set, disabled } = useContext(FormCtx);
  const v = getPath(data, path);
  return (
    <FieldShell path={path} label={label}>
      <NativeSelect id={path} disabled={disabled} value={v === true ? "ya" : v === false ? "tidak" : ""} onChange={(e) => set(path, e.target.value === "" ? "" : e.target.value === "ya")}>
        <option value="">Pilih...</option><option value="ya">Ada</option><option value="tidak">Tidak ada</option>
      </NativeSelect>
    </FieldShell>
  );
}

function Cond({ path, label }: { path: string; label: string }) {
  const { data } = useContext(FormCtx);
  return (
    <fieldset className="rounded-md border p-3">
      <legend className="px-1 text-sm font-semibold">{label} <span className="font-normal text-muted-foreground">(jumlah unit: {formatNumber(sumCond(getPath(data, path)))})</span></legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Num path={`${path}.baik`} label="Baik" compact /><Num path={`${path}.rusakRingan`} label="Rusak ringan" compact />
        <Num path={`${path}.rusakSedang`} label="Rusak sedang" compact /><Num path={`${path}.rusakBerat`} label="Rusak berat" compact />
      </div>
    </fieldset>
  );
}

function Section({ no, title, desc, children }: { no: number; title: string; desc?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">{no}</span>{title}</CardTitle>{desc && <CardDescription>{desc}</CardDescription>}</CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

type SaveState = "idle" | "saving" | "saved" | "retrying" | "error";
const SUBMITTED = ["Sudah Dikirim", "Menunggu Verifikasi", "Disetujui"];

/** Cadangan draft di perangkat: bila jaringan putus atau tab tertutup, isian tidak hilang dan dipulihkan saat link dibuka lagi. */
const backupKey = (token: string) => `sip-form-draft:${token.slice(0, 40)}`;
const readBackup = (token: string): { data: Json; at: number } | null => { try { const v = localStorage.getItem(backupKey(token)); return v ? (JSON.parse(v) as { data: Json; at: number }) : null; } catch { return null; } };
const writeBackup = (token: string, data: Json) => { try { localStorage.setItem(backupKey(token), JSON.stringify({ data, at: Date.now() })); } catch { /* penyimpanan penuh/dinonaktifkan: abaikan */ } };
const clearBackup = (token: string) => { try { localStorage.removeItem(backupKey(token)); } catch { /* abaikan */ } };

export function PublicForm({ token }: { token: string }) {
  const [view, setView] = useState<PublicFormView | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [data, setData] = useState<Json>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const dataRef = useRef<Json>({});
  const dirtyRef = useRef(false);        // ada perubahan yang belum sampai ke server
  const savingRef = useRef<Promise<boolean> | null>(null); // hanya satu permintaan simpan pada satu waktu (urutan terjaga)
  const submitRef = useRef(false);       // penjaga klik ganda "Kirim Data"
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const url = `/api/formulir/${encodeURIComponent(token)}`;

  useEffect(() => {
    api<{ form: PublicFormView }>(url, {}, { admin: false, retries: 3 }).then(
      ({ form }) => {
        let d = initialData(form);
        const backup = readBackup(token);
        const serverAt = form.lastSavedAt ? new Date(form.lastSavedAt).getTime() : 0;
        if (!form.locked && backup && backup.at > serverAt + 1000 && JSON.stringify(backup.data) !== JSON.stringify(d)) {
          d = backup.data; dirtyRef.current = true;
          toast.info("Isian terakhir dari perangkat ini dipulihkan", { description: "Data akan disimpan ke server otomatis." });
        }
        dataRef.current = d; setData(d); setView(form); setSavedAt(form.lastSavedAt);
        if (dirtyRef.current) scheduleSave(800);
      },
      (e: unknown) => setFatal(e instanceof Error ? e.message : "Formulir tidak dapat dimuat."),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  const locked = !view || view.locked;

  /** Menyimpan versi terbaru draft. Satu permintaan pada satu waktu; percobaan ulang bertahap bila jaringan gagal. */
  const flush = useCallback((manual: boolean): Promise<boolean> => {
    if (savingRef.current) return savingRef.current.then(() => (dirtyRef.current ? flush(manual) : true));
    const run = async (): Promise<boolean> => {
      let attempt = 0;
      for (;;) {
        const snapshot = dataRef.current;
        dirtyRef.current = false; setSaveState(attempt === 0 ? "saving" : "retrying"); setSaveError(null);
        try {
          const { form } = await api<{ form: PublicFormView }>(url, { method: "PUT", body: JSON.stringify({ data: snapshot, manual }) }, { admin: false, timeout: 20_000 });
          setView((v) => (v ? { ...v, status: form.status, progress: form.progress, lastSavedAt: form.lastSavedAt } : form));
          setSavedAt(form.lastSavedAt);
          if (dirtyRef.current) { attempt = 0; continue; } // ada ketikan baru selama menyimpan: simpan lagi versi terbaru
          clearBackup(token); setSaveState("saved");
          if (manual) toast.success("Draft tersimpan", { description: "Anda dapat melanjutkan nanti dengan link yang sama." });
          return true;
        } catch (e) {
          dirtyRef.current = true;
          const permanent = e instanceof ApiClientError && !e.network && e.status < 500 && e.status !== 429;
          if (permanent) { setSaveState("error"); setSaveError(e.message); if (e.status === 423) setView((v) => (v ? { ...v, locked: true, lockReason: e.message } : v)); return false; }
          if (++attempt > 3) { setSaveState("error"); setSaveError("Belum tersimpan di server. Isian aman di perangkat ini dan akan dicoba lagi."); return false; }
          setSaveState("retrying"); // langsung beri tahu pengguna bahwa sistem mencoba lagi
          await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)));
        }
      }
    };
    const p = run().finally(() => { savingRef.current = null; });
    savingRef.current = p;
    return p;
  }, [url, token]);

  function scheduleSave(delay = 2500) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (!submitRef.current) void flush(false); }, delay);
  }

  const set = useCallback((path: string, v: unknown) => {
    const next = setPath(dataRef.current, path, v);
    dataRef.current = next; dirtyRef.current = true;
    setData(next);
    setErrors((e) => { if (!e[path]) return e; const n = { ...e }; delete n[path]; return n; });
    writeBackup(token, next);
    scheduleSave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Peringatan sebelum menutup halaman bila masih ada isian yang belum tersimpan di server.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirtyRef.current || savingRef.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const submit = async () => {
    if (submitRef.current) return; // klik ganda diabaikan
    submitRef.current = true; setSubmitting(true); setConfirm(false);
    if (timer.current) clearTimeout(timer.current);
    try {
      if (savingRef.current) await savingRef.current;
      const { form } = await api<{ form: PublicFormView & { alreadySubmitted?: boolean } }>(`${url}/submit`, { method: "POST", body: JSON.stringify({ data: dataRef.current }) }, { admin: false, timeout: 30_000, retries: 2 });
      clearBackup(token); dirtyRef.current = false;
      setView(form); setSaveState("idle"); window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success("Data berhasil dikirim", { description: "Terima kasih. Data akan diperiksa oleh Dinas." });
    } catch (e) {
      if (e instanceof ApiClientError && e.issues) {
        const map: Record<string, string> = {};
        for (const i of e.issues) map[i.path] = i.message;
        setErrors(map);
        toast.error("Data belum lengkap", { description: `${e.issues.length} isian perlu dilengkapi atau diperbaiki.` });
        const first = e.issues[0].path;
        setTimeout(() => document.querySelector<HTMLElement>(`[data-field="${first}"] input, [data-field="${first}"] select`)?.focus(), 50);
      } else {
        // Respons mungkin hilang padahal data sudah masuk: periksa status di server sebelum menyatakan gagal.
        const check = await api<{ form: PublicFormView }>(url, {}, { admin: false, retries: 1 }).catch(() => null);
        if (check && SUBMITTED.includes(check.form.status)) {
          clearBackup(token); setView(check.form);
          toast.success("Data berhasil dikirim", { description: "Terima kasih. Data akan diperiksa oleh Dinas." });
        } else toast.error("Data belum terkirim", { description: `${e instanceof Error ? e.message : "Terjadi kesalahan."} Isian Anda aman; silakan tekan Kirim Data lagi.` });
      }
    } finally { submitRef.current = false; setSubmitting(false); }
  };

  const deferred = useDeferredValue(data);
  const progress = useMemo(() => (view ? computeProgress(deferred, view.school.jenjang) : 0), [deferred, view]);
  const ctx = useMemo<Ctx>(() => ({ data, errors, set, disabled: locked }), [data, errors, set, locked]);
  const rows = (getPath(data, "pesertaDidik.perKelas") as { laki: unknown; perempuan: unknown }[] | undefined) ?? [];
  const sumRows = (k: "laki" | "perempuan") => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0);
  const totalGuru = ["pns", "pppk", "nonPns"].reduce((a, k) => a + (Number(getPath(data, `guru.${k}`)) || 0), 0);

  const header = (
    <header className="border-b border-white/70 bg-white/90 shadow-card">
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
        <Logo size={40} />
        <div className="leading-tight"><p className="text-sm font-semibold">Formulir Pendataan Sekolah</p><p className="text-xs text-muted-foreground">{siteConfig.agency}</p></div>
      </div>
    </header>
  );

  if (fatal) return (
    <div className="min-h-screen">{header}
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger"><AlertTriangle className="h-7 w-7" aria-hidden="true" /></span>
        <h1 className="text-xl font-bold">Link tidak dapat dibuka</h1><p className="mt-2 text-muted-foreground">{fatal}</p>
        <p className="mt-4 text-sm text-muted-foreground">Hubungi {siteConfig.agencyShort} untuk meminta link yang baru.</p>
      </main>
    </div>
  );
  if (!view) return <div className="min-h-screen">{header}<main className="mx-auto max-w-4xl space-y-4 px-4 py-8" role="status" aria-label="Memuat formulir"><LoadingPill label="Membuka formulir" /><Card className="space-y-3 p-6"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-1/3" /></Card><Card className="space-y-4 p-6"><Skeleton className="h-6 w-40" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></Card></main></div>;

  const s = view.school;
  return (
    <FormCtx.Provider value={ctx}>
      <div className="min-h-screen pb-28">
        {header}
        <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
          <Card>
            <CardHeader><CardTitle>{s.nama}</CardTitle><CardDescription>Identitas berikut diambil otomatis dari link Anda.</CardDescription></CardHeader>
            <CardContent><dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {[["NPSN", s.npsn ?? "Belum tercatat (mohon isi di bawah)"], ["Jenjang", s.jenjang], ["Status", s.status], ["Kecamatan", s.kecamatan]].map(([k, v]) => <div key={k} className="flex gap-2"><dt className="w-24 text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl></CardContent>
          </Card>

          {view.revisionNote && (
            <div role="alert" className="flex gap-3 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" /><div><p className="font-semibold text-danger">Dinas meminta perbaikan data</p><p className="text-neutral-800">{view.revisionNote}</p></div></div>
          )}
          {view.locked ? (
            <div role="status" className="flex gap-3 rounded-lg border bg-card p-4 text-sm">{view.status === "Disetujui" ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" /> : <Lock className="mt-0.5 h-5 w-5 shrink-0 text-neutral-600" aria-hidden="true" />}<div><p className="font-semibold">{view.status}</p><p className="text-muted-foreground">{view.lockReason}</p>{view.submittedAt && <p className="mt-1 text-xs text-muted-foreground">Dikirim {formatDateTime(view.submittedAt)}</p>}</div></div>
          ) : (
            <p className="flex items-center gap-2 rounded-lg border border-white/70 bg-white/90 px-4 py-2.5 text-sm text-neutral-700 shadow-card"><Clock className="h-4 w-4" aria-hidden="true" />Batas pengisian: <strong className="text-foreground">{formatDateTime(view.expiresAt)}</strong>. Isian tersimpan otomatis sebagai draft.</p>
          )}

          <Section no={1} title="Identitas sekolah">
            <div className="grid gap-4 sm:grid-cols-2">
              <Txt path="identitas.npsn" label="NPSN" maxLength={8} hint="8 digit, sesuai data pokok sekolah" /><Txt path="identitas.alamat" label="Alamat" maxLength={250} /><Txt path="identitas.kelurahan" label="Kelurahan" maxLength={80} />
              <Txt path="identitas.kodePos" label="Kode pos" maxLength={5} /><Txt path="identitas.telepon" label="Telepon sekolah" type="tel" />
              <Txt path="identitas.email" label="Email sekolah" type="email" /><Txt path="identitas.kepalaSekolah" label="Nama kepala sekolah" />
              <Num path="identitas.tahunBerdiri" label="Tahun berdiri" />
              <Sel path="identitas.akreditasi" label="Akreditasi" options={[{ value: "A", label: "A" }, { value: "B", label: "B" }, { value: "C", label: "C" }, { value: "Belum", label: "Belum terakreditasi" }]} />
              <Dec path="identitas.lat" label="Lintang lokasi (opsional)" hint="Mis. -0.0263 (salin dari Google Maps)" /><Dec path="identitas.lng" label="Bujur lokasi (opsional)" hint="Mis. 109.3425" />
              <Txt path="identitas.picNama" label="Nama pengisi formulir" /><Txt path="identitas.picJabatan" label="Jabatan pengisi" /><Txt path="identitas.picKontak" label="Kontak pengisi (HP/WA)" type="tel" />
            </div>
          </Section>

          <Section no={2} title="Peserta didik" desc="Isi jumlah per kelas. Total dihitung otomatis.">
            <div className="overflow-x-auto"><table className="w-full min-w-[28rem] text-sm"><thead><tr className="text-left text-xs uppercase text-neutral-700"><th className="py-2 pr-2">Kelas</th><th className="px-2">Laki-laki</th><th className="px-2">Perempuan</th><th className="px-2">Jumlah</th><th /></tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={i} className="align-top"><td className="py-1 pr-2"><Txt path={`pesertaDidik.perKelas.${i}.kelas`} label={`Nama kelas ${i + 1}`} /></td>
                  <td className="px-2 py-1"><Num path={`pesertaDidik.perKelas.${i}.laki`} label={`Laki-laki kelas ${i + 1}`} /></td><td className="px-2 py-1"><Num path={`pesertaDidik.perKelas.${i}.perempuan`} label={`Perempuan kelas ${i + 1}`} /></td>
                  <td className="px-2 py-1 pt-7 tabular-nums">{formatNumber((Number(r.laki) || 0) + (Number(r.perempuan) || 0))}</td>
                  <td className="py-1 pt-6">{!locked && rows.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label={`Hapus kelas ${i + 1}`} onClick={() => set("pesertaDidik.perKelas", rows.filter((_, j) => j !== i))}><Trash2 className="text-danger" /></Button>}</td></tr>
              ))}</tbody>
              <tfoot><tr className="font-semibold"><td className="py-2">Total</td><td className="px-2 tabular-nums">{formatNumber(sumRows("laki"))}</td><td className="px-2 tabular-nums">{formatNumber(sumRows("perempuan"))}</td><td className="px-2 tabular-nums">{formatNumber(sumRows("laki") + sumRows("perempuan"))}</td><td /></tr></tfoot></table></div>
            {!locked && rows.length < 20 && <Button type="button" variant="outline" size="sm" onClick={() => set("pesertaDidik.perKelas", [...rows, { kelas: "", laki: "", perempuan: "" }])}><Plus /> Tambah baris kelas</Button>}
            <div className="grid gap-4 sm:grid-cols-4"><Num path="pesertaDidik.baru" label="Peserta didik baru" /><Num path="pesertaDidik.mutasi" label="Mutasi keluar" /><Num path="pesertaDidik.putusSekolah" label="Putus sekolah" /><Num path="pesertaDidik.disabilitas" label="Peserta didik disabilitas" /></div>
          </Section>

          <Section no={3} title="Guru dan tenaga kependidikan" desc={`Total guru: ${formatNumber(totalGuru)}`}>
            <div className="grid gap-4 sm:grid-cols-3"><Num path="guru.pns" label="Guru PNS" /><Num path="guru.pppk" label="Guru PPPK" /><Num path="guru.nonPns" label="Guru non-ASN" />
              <Num path="guru.sertifikasi" label="Guru bersertifikat pendidik" /><Num path="guru.s1Keatas" label="Guru berpendidikan S1 ke atas" /><Num path="guru.tendik" label="Tenaga kependidikan" /></div>
          </Section>

          <Section no={4} title="Rombongan belajar">
            <div className="grid gap-4 sm:grid-cols-2"><Num path="rombel.jumlah" label="Jumlah rombongan belajar" hint={rows.length ? `Rata-rata ${Number(getPath(data, "rombel.jumlah")) > 0 ? formatNumber(Math.round((sumRows("laki") + sumRows("perempuan")) / Number(getPath(data, "rombel.jumlah")))) : "-"} peserta didik per rombel` : undefined} /></div>
          </Section>

          <Section no={5} title="Sarana dan prasarana" desc="Isi jumlah unit menurut kondisi. Isi 0 bila tidak ada.">
            <Cond path="sarana.ruangKelas" label="Ruang kelas" /><Cond path="sarana.perpustakaan" label="Perpustakaan" /><Cond path="sarana.laboratorium" label="Laboratorium" /><Cond path="sarana.sanitasi" label="Toilet/sanitasi" />
            <div className="grid gap-4 sm:grid-cols-3"><Num path="sarana.mejaSiswa" label="Meja siswa (unit)" /><Num path="sarana.kursiSiswa" label="Kursi siswa (unit)" /><Num path="sarana.komputer" label="Komputer (unit)" /><Yn path="sarana.listrik" label="Listrik" /><Yn path="sarana.internet" label="Akses internet" /></div>
          </Section>

          <Section no={6} title="Kebutuhan sekolah" desc="Perkiraan kebutuhan untuk satu tahun ke depan.">
            <div className="grid gap-4 sm:grid-cols-3"><Num path="kebutuhan.guru" label="Tambahan guru (orang)" /><Num path="kebutuhan.ruangKelas" label="Ruang kelas baru (unit)" /><Num path="kebutuhan.rehabRuangKelas" label="Rehabilitasi ruang kelas (unit)" /><Num path="kebutuhan.mebeler" label="Mebeler (set)" /><Num path="kebutuhan.sanitasi" label="Perbaikan/penambahan toilet (unit)" /></div>
            {(["lainnya", "catatan"] as const).map((k) => (
              <div key={k} className="space-y-1.5"><Label htmlFor={`kebutuhan.${k}`}>{k === "lainnya" ? "Kebutuhan lainnya (opsional)" : "Catatan tambahan (opsional)"}</Label>
                <textarea id={`kebutuhan.${k}`} rows={3} maxLength={1000} disabled={locked} value={String(getPath(data, `kebutuhan.${k}`) ?? "")} onChange={(e) => set(`kebutuhan.${k}`, e.target.value)} className="w-full rounded-md border border-input bg-card p-3 text-sm disabled:opacity-50" /></div>
            ))}
          </Section>
        </main>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 backdrop-blur">
          <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="mb-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground" aria-live="polite">
                <span>Progres pengisian</span>
                {saveState === "saving" && <span className="inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Menyimpan...</span>}
                {saveState === "retrying" && <span className="inline-flex items-center gap-1 text-warning"><Loader2 className="h-3 w-3 animate-spin" /> Koneksi lambat, mencoba lagi...</span>}
                {saveState === "saved" && <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="h-3 w-3" /> Tersimpan{savedAt ? ` ${formatDateTime(savedAt)}` : ""}</span>}
                {saveState === "idle" && savedAt && <span>· tersimpan {formatDateTime(savedAt)}</span>}
                {saveState === "error" && <span role="alert" className="inline-flex items-center gap-1 text-danger"><AlertTriangle className="h-3 w-3" /> {saveError} <button type="button" className="underline" onClick={() => void flush(true)}>Coba lagi</button></span>}
              </p>
              <Progress value={locked ? view.progress : progress} tone={progress >= 100 ? "success" : "primary"} label="Progres pengisian formulir" />
            </div>
            {!locked && (<div className="flex gap-2">
              <Button variant="outline" onClick={() => void flush(true)} disabled={saveState === "saving" || saveState === "retrying" || submitting}>{saveState === "saving" || saveState === "retrying" ? <Loader2 className="animate-spin" /> : <Save />} Simpan Draft</Button>
              <Button onClick={() => setConfirm(true)} disabled={submitting} aria-busy={submitting}>{submitting ? <><Loader2 className="animate-spin" /> Mengirim...</> : <><Send /> Kirim Data</>}</Button>
            </div>)}
          </div>
        </div>
        <Dialog open={confirm} onOpenChange={setConfirm}>
          <DialogContent><DialogHeader><DialogTitle>Kirim data sekarang?</DialogTitle><DialogDescription>Setelah dikirim, formulir terkunci dan diperiksa oleh Dinas. Anda hanya dapat mengubahnya kembali bila Dinas meminta perbaikan.</DialogDescription></DialogHeader>
            <DialogFooter><Button variant="outline" onClick={() => setConfirm(false)}>Periksa lagi</Button><Button onClick={() => void submit()} disabled={submitting}>Ya, kirim data</Button></DialogFooter></DialogContent>
        </Dialog>
      </div>
    </FormCtx.Provider>
  );
}
