"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, CheckCircle2, Copy, ExternalLink, Link2, Loader2, Mail, MessageCircle, RefreshCw, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReportTable } from "@/components/shared/ReportTable";
import { formatDateTime, formatNumber } from "@/lib/format";
import { EVENT_META, type EventGroup } from "@/lib/pendataan-events";
import { getPath } from "@/lib/pendataan-schema";
import { buildFormUrl, formMessage, mailtoUrl, pendataanService, whatsappUrl } from "@/services/pendataanService";
import type { School } from "@/types";
import type { AdminAction, FormDetail } from "@/types/pendataan";
import { EventList } from "./EventList";
import { PendataanView } from "./PendataanView";
import { StatusPendataanBadge } from "./StatusPendataanBadge";

const n = (d: unknown, p: string) => Number(getPath(d, p)) || 0;

export function FormManageDialog({ school, formId, open, onOpenChange, onChanged, initialTab = "link" }: {
  school: School | null; formId: string | null; open: boolean; onOpenChange: (o: boolean) => void; onChanged: () => void; initialTab?: string;
}) {
  const [form, setForm] = useState<FormDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(14);
  const [wa, setWa] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [extend, setExtend] = useState(7);
  const [filter, setFilter] = useState<EventGroup | "Semua">("Semua");
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab); setNote(""); setFilter("Semua"); setForm(null);
    if (!formId) { setWa(""); setEmail(""); return; }
    setLoading(true);
    pendataanService.detail(formId).then((f) => { setForm(f); setWa(f.contactWa); setEmail(f.contactEmail); }, (e: Error) => toast.error("Gagal memuat formulir", { description: e.message })).finally(() => setLoading(false));
  }, [open, formId, initialTab]);

  const run = async (fn: () => Promise<FormDetail>, ok?: string) => {
    setBusy(true);
    try { const f = await fn(); setForm(f); onChanged(); if (ok) toast.success(ok); return f; }
    catch (e) { toast.error("Aksi gagal", { description: e instanceof Error ? e.message : undefined }); return null; }
    finally { setBusy(false); }
  };
  const act = (a: AdminAction, ok?: string) => run(() => pendataanService.act(form!.id, a), ok);

  const url = form ? buildFormUrl(form.linkPath) : "";
  const text = form ? formMessage(form.schoolName, url, form.expiresAt) : "";
  const saveContact = () => act({ action: "updateContact", wa, email }, "Kontak disimpan");

  const create = async () => {
    if (!school) return;
    await run(() => pendataanService.create(school, { days, wa, email }), "Link formulir dibuat");
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast.success("Link disalin"); void act({ action: "copied" }); } catch { toast.error("Tidak dapat menyalin otomatis", { description: "Salin manual dari kolom link." }); }
  };
  const sendWa = async () => {
    if (!wa.trim()) { toast.error("Isi nomor WhatsApp sekolah terlebih dahulu"); return; }
    if (form && (form.contactWa !== wa || form.contactEmail !== email)) await act({ action: "updateContact", wa, email });
    window.open(whatsappUrl(wa, text), "_blank", "noopener");
    await act({ action: "sent", via: "whatsapp" }, "Pengiriman WhatsApp dicatat");
  };
  const sendMail = async () => {
    if (!email.trim()) { toast.error("Isi email sekolah terlebih dahulu"); return; }
    if (form && (form.contactWa !== wa || form.contactEmail !== email)) await act({ action: "updateContact", wa, email });
    window.location.href = mailtoUrl(email, `Pendataan Sekolah: ${form?.schoolName ?? ""}`, text);
    await act({ action: "sent", via: "email" }, "Pengiriman email dicatat");
  };

  const sub = form?.submitted ?? null;
  const cmp = sub && school ? [
    ["Peserta didik", school.jumlahSiswa, ((getPath(sub, "pesertaDidik.perKelas") as { laki: number; perempuan: number }[]) ?? []).reduce((a, k) => a + k.laki + k.perempuan, 0)],
    ["Guru", school.jumlahGuru, n(sub, "guru.pns") + n(sub, "guru.pppk") + n(sub, "guru.nonPns")],
    ["Tenaga kependidikan", school.jumlahTendik, n(sub, "guru.tendik")], ["Rombongan belajar", school.jumlahRombel, n(sub, "rombel.jumlah")], ["Kursi siswa", school.fasilitasRingkas.kursi, n(sub, "sarana.kursiSiswa")],
  ] as [string, number, number][] : [];
  const events = (form?.events ?? []).filter((e) => filter === "Semua" || EVENT_META[e.type]?.group === filter);
  const canVerify = !!form && ["Sudah Dikirim", "Menunggu Verifikasi", "Disetujui"].includes(form.status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{school?.nama ?? form?.schoolName ?? "Formulir pendataan"}</DialogTitle>
          <DialogDescription>NPSN {school?.npsn ?? form?.npsn ?? "belum ada"} · {school?.jenjang ?? form?.school.jenjang} · {school?.kecamatan ?? form?.school.kecamatan}</DialogDescription>
        </DialogHeader>
        {loading ? <Skeleton className="h-64 w-full" /> : (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList><TabsTrigger value="link">Link & Pengiriman</TabsTrigger><TabsTrigger value="data" disabled={!form}>Data & Verifikasi</TabsTrigger><TabsTrigger value="riwayat" disabled={!form}>Riwayat</TabsTrigger></TabsList>

            <TabsContent value="link" className="space-y-4">
              {!form ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">Sistem akan membuat link unik berdasarkan identitas dan NPSN sekolah. Sekolah tidak memerlukan akun atau login.</p>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5"><Label htmlFor="bw">Batas pengisian (hari)</Label><Input id="bw" type="number" min={1} max={90} value={days} onChange={(e) => setDays(Number(e.target.value))} /></div>
                    <div className="space-y-1.5"><Label htmlFor="wa0">WhatsApp sekolah</Label><Input id="wa0" type="tel" placeholder="08xxxxxxxxxx" value={wa} onChange={(e) => setWa(e.target.value)} /></div>
                    <div className="space-y-1.5"><Label htmlFor="em0">Email sekolah</Label><Input id="em0" type="email" placeholder="sekolah@contoh.sch.id" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                  </div>
                  <Button onClick={create} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Send />} Buat & Kirim Formulir</Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3"><StatusPendataanBadge status={form.status} expired={form.expired} /><span className="text-sm text-muted-foreground">Berlaku sampai {formatDateTime(form.expiresAt)}</span></div>
                  <div className="space-y-1.5"><Label htmlFor="flink">Link formulir (unik untuk sekolah ini)</Label>
                    <div className="flex gap-2"><Input id="flink" readOnly value={url} onFocus={(e) => e.currentTarget.select()} /><Button variant="outline" onClick={copy}><Copy /> Salin</Button><Button variant="outline" size="icon" aria-label="Buka link formulir" asChild><a href={form.linkPath} target="_blank" rel="noopener noreferrer"><ExternalLink /></a></Button></div></div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5"><Label htmlFor="wa1">WhatsApp sekolah</Label><Input id="wa1" type="tel" placeholder="08xxxxxxxxxx" value={wa} onChange={(e) => setWa(e.target.value)} /></div>
                    <div className="space-y-1.5"><Label htmlFor="em1">Email sekolah</Label><Input id="em1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={sendWa} disabled={busy}><MessageCircle /> Kirim via WhatsApp</Button>
                    <Button variant="outline" onClick={sendMail} disabled={busy}><Mail /> Kirim via Email</Button>
                    <Button variant="outline" onClick={() => act({ action: "sent", via: "manual" }, "Ditandai sudah dikirim")} disabled={busy}><CheckCircle2 /> Tandai sudah dikirim</Button>
                    <Button variant="ghost" onClick={saveContact} disabled={busy}>Simpan kontak</Button>
                  </div>
                  <div className="space-y-1.5"><Label htmlFor="pesan">Pratinjau pesan</Label><textarea id="pesan" readOnly rows={6} value={text} className="w-full rounded-md border border-input bg-muted p-3 text-sm" /></div>
                  <div className="flex flex-wrap gap-2 border-t pt-4">
                    <Button variant="outline" size="sm" disabled={busy} onClick={() => act({ action: "extend", days: extend }, `Batas waktu +${extend} hari`)}><CalendarPlus /> Perpanjang batas waktu</Button>
                    <Input aria-label="Jumlah hari perpanjangan" type="number" min={1} max={90} value={extend} onChange={(e) => setExtend(Number(e.target.value))} className="h-9 w-20" /><span className="self-center text-sm text-muted-foreground">hari</span>
                    <Button variant="ghost" size="sm" disabled={busy} onClick={() => { if (window.confirm("Link lama akan berhenti berlaku dan link baru dibuat. Lanjutkan?")) void act({ action: "rotate" }, "Link baru dibuat"); }}><RefreshCw /> Buat ulang link</Button>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="data" className="space-y-4">
              {form && (<>
                <div className="flex flex-wrap items-center gap-3"><StatusPendataanBadge status={form.status} expired={form.expired} /><div className="w-48"><Progress value={form.progress} label="Progres pengisian" /></div>{form.submittedAt && <span className="text-sm text-muted-foreground">Dikirim {formatDateTime(form.submittedAt)}</span>}</div>
                {form.revisionNote && <p className="rounded-md bg-warning-soft px-3 py-2 text-sm text-[#7A4A00]"><strong>Catatan perbaikan terakhir:</strong> {form.revisionNote}</p>}
                {!sub ? <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">Sekolah belum mengirim data. Progres draft {form.progress}%{form.lastSavedAt ? `, terakhir disimpan ${formatDateTime(form.lastSavedAt)}` : ""}.</p> : (<>
                  {cmp.length > 0 && <div><h3 className="mb-2 font-semibold">Perbandingan dengan data SIP saat ini</h3><ReportTable caption="Perbandingan data" rows={cmp} columns={[{ header: "Indikator", value: (r) => r[0] }, { header: "Data SIP", align: "right", value: (r) => formatNumber(r[1]) }, { header: "Data sekolah", align: "right", value: (r) => formatNumber(r[2]) }, { header: "Selisih", align: "right", value: (r) => `${r[2] - r[1] > 0 ? "+" : ""}${formatNumber(r[2] - r[1])}` }]} /></div>}
                  <PendataanView data={sub} />
                  <div className="space-y-3 rounded-lg border bg-neutral-50 p-4">
                    <h3 className="font-semibold">Verifikasi data</h3>
                    <div className="space-y-1.5"><Label htmlFor="catatan-v">Catatan (wajib untuk permintaan perbaikan)</Label><textarea id="catatan-v" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-md border border-input bg-card p-3 text-sm" placeholder="Mis. Jumlah guru PNS tidak sesuai data kepegawaian, mohon diperiksa kembali." /></div>
                    <div className="flex flex-wrap items-center gap-2">
                      {form.status === "Sudah Dikirim" && <Button variant="outline" disabled={busy} onClick={() => act({ action: "startVerify" }, "Pemeriksaan dimulai")}>Mulai verifikasi</Button>}
                      {canVerify && form.status !== "Disetujui" && <Button disabled={busy} onClick={() => act({ action: "approve", catatan: note }, "Data disetujui dan diterapkan ke SIP")}><CheckCircle2 /> Setujui & Terapkan ke Data SIP</Button>}
                      <Button variant="danger" disabled={busy || note.trim().length < 5} onClick={() => act({ action: "requestRevision", note, extendDays: extend }, "Permintaan perbaikan dikirim ke sekolah (link sama)").then(() => setNote(""))}><RotateCcw /> Minta Perbaikan</Button>
                      <span className="text-xs text-muted-foreground">Link yang sama berlaku {extend} hari untuk perbaikan.</span>
                    </div>
                    {form.status === "Perlu Perbaikan" && <p className="flex items-center gap-1 text-xs text-muted-foreground"><Link2 className="h-3 w-3" aria-hidden="true" />Kirim ulang link melalui tab Link & Pengiriman agar sekolah mengetahui permintaan ini.</p>}
                  </div>
                </>)}
              </>)}
            </TabsContent>

            <TabsContent value="riwayat" className="space-y-3">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter riwayat">
                {(["Semua", "Pengiriman", "Pengisian", "Verifikasi"] as const).map((g) => <Button key={g} size="sm" variant={filter === g ? "default" : "outline"} onClick={() => setFilter(g)}>{g === "Pengiriman" ? "Pengiriman formulir" : g === "Pengisian" ? "Pengisian" : g === "Verifikasi" ? "Verifikasi" : "Semua"}</Button>)}
              </div>
              <EventList events={events} />
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
