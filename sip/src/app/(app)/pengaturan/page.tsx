"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { useAsync } from "@/hooks/use-async";
import { useYears } from "@/hooks/use-education-data";
import { JENJANG_LIST } from "@/lib/constants";
import { settingsService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";
import type { AppSettings } from "@/types";

export default function PengaturanPage() {
  const user = useAuthStore((s) => s.user);
  const setCollapsed = useUiStore((s) => s.setSidebarCollapsed);
  const years = useYears();
  const { data, loading, error, reload } = useAsync(() => settingsService.get(), []);
  const [form, setForm] = useState<AppSettings | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setForm(data); }, [data]);

  const save = async () => {
    if (!form) return;
    if (Object.values(form.ambangRasio).some((v) => !(v >= 1))) { toast.error("Ambang rasio minimal 1"); return; }
    setSaving(true);
    try { await settingsService.update(form); setCollapsed(form.sidebarDefaultCollapsed); } catch { /* galat sudah ditampilkan */ } finally { setSaving(false); }
  };
  const ins = (k: keyof AppSettings["instansi"], v: string) => form && setForm({ ...form, instansi: { ...form.instansi, [k]: v } });
  const taOptions = form && !years.includes(form.tahunAjaranAktif) ? [...years, form.tahunAjaranAktif] : years;

  return (
    <>
      <PageHeader title="Pengaturan & Profil" description="Identitas instansi, tahun ajaran, dan ambang rasio." breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Pengaturan" }]} />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading || !form ? <Skeleton className="h-96 w-full" /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Profil</CardTitle></CardHeader>
            <CardContent className="flex items-center gap-4">
              <Avatar className="h-14 w-14"><AvatarFallback className="text-lg">AS</AvatarFallback></Avatar>
              <dl className="grid grid-cols-[6rem_1fr] gap-y-1 text-sm"><dt className="text-muted-foreground">Email</dt><dd className="break-all">{user?.email}</dd><dt className="text-muted-foreground">Role</dt><dd>Admin SIP</dd></dl>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Preferensi tampilan dan tahun ajaran</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2"><Checkbox id="sb" checked={form.sidebarDefaultCollapsed} onCheckedChange={(c) => setForm({ ...form, sidebarDefaultCollapsed: c === true })} /><Label htmlFor="sb" className="font-normal">Sidebar diciutkan secara default</Label></div>
              <Field id="ta-aktif" label="Tahun ajaran aktif" hint="Data tahun ajaran ini yang tampil di dashboard dan menjadi tujuan penerapan hasil pendataan sekolah."><NativeSelect id="ta-aktif" value={form.tahunAjaranAktif} onChange={(e) => setForm({ ...form, tahunAjaranAktif: e.target.value })}>{taOptions.map((t) => <option key={t}>{t}</option>)}</NativeSelect></Field>
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Identitas instansi</CardTitle><CardDescription>Dipakai pada kop, nomor, dan tanda tangan laporan.</CardDescription></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <Field id="i-nama" label="Nama instansi"><Input id="i-nama" value={form.instansi.nama} onChange={(e) => ins("nama", e.target.value)} /></Field>
              <Field id="i-kode" label="Kode surat" hint="Mis. DISDIKBUD"><Input id="i-kode" value={form.instansi.kodeSurat} onChange={(e) => ins("kodeSurat", e.target.value)} /></Field>
              <Field id="i-alamat" label="Alamat" className="sm:col-span-2"><Input id="i-alamat" value={form.instansi.alamat} onChange={(e) => ins("alamat", e.target.value)} /></Field>
              <Field id="i-tel" label="Telepon"><Input id="i-tel" value={form.instansi.telepon} onChange={(e) => ins("telepon", e.target.value)} /></Field>
              <Field id="i-email" label="Email"><Input id="i-email" type="email" value={form.instansi.email} onChange={(e) => ins("email", e.target.value)} /></Field>
              <Field id="i-kadis" label="Nama Kepala Dinas"><Input id="i-kadis" value={form.instansi.kepalaDinas} onChange={(e) => ins("kepalaDinas", e.target.value)} /></Field>
              <Field id="i-nip" label="NIP Kepala Dinas"><Input id="i-nip" value={form.instansi.nip} onChange={(e) => ins("nip", e.target.value)} /></Field>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Ambang rasio siswa:guru</CardTitle><CardDescription>Maksimum siswa per guru. Sesuaikan dengan kebijakan.</CardDescription></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {JENJANG_LIST.map((j) => <Field key={j} id={`r-${j}`} label={`${j} (1:n)`}><Input id={`r-${j}`} type="number" min={1} value={form.ambangRasio[j]} onChange={(e) => setForm({ ...form, ambangRasio: { ...form.ambangRasio, [j]: Number(e.target.value) } })} /></Field>)}
            </CardContent>
          </Card>
          <div className="flex flex-wrap gap-2 lg:col-span-2"><Button onClick={save} disabled={saving}><Save /> Simpan pengaturan</Button></div>
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Informasi sistem</CardTitle></CardHeader>
            <CardContent><dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm"><dt className="text-muted-foreground">Sistem</dt><dd>{siteConfig.name}</dd><dt className="text-muted-foreground">Instansi</dt><dd>{siteConfig.agency}</dd><dt className="text-muted-foreground">Versi</dt><dd>{siteConfig.version}</dd><dt className="text-muted-foreground">Basis data</dt><dd>Supabase (PostgreSQL)</dd></dl></CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
