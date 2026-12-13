"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SchoolMap } from "@/components/map";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { ReportTable } from "@/components/shared/ReportTable";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveYear, useEducationData, useMetrics } from "@/hooks/use-education-data";
import { api } from "@/lib/api";
import { formatDate, formatDecimal, formatNumber } from "@/lib/format";
import type { SchoolFacilities } from "@/types";

const FAS_ROWS: { key: string; label: string }[] = [
  { key: "ruangKepsek", label: "Ruang kepala sekolah" }, { key: "ruangGuru", label: "Ruang guru" }, { key: "ruangTU", label: "Ruang TU" },
  { key: "labIPA", label: "Laboratorium IPA" }, { key: "labFisika", label: "Laboratorium Fisika" }, { key: "labBiologi", label: "Laboratorium Biologi" },
  { key: "wcGuruL", label: "WC guru laki-laki" }, { key: "wcGuruP", label: "WC guru perempuan" }, { key: "wcSiswaL", label: "WC siswa laki-laki" }, { key: "wcSiswaP", label: "WC siswa perempuan" },
];

export default function SchoolDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useEducationData();
  const ta = useActiveYear();
  const metrics = useMetrics(data, ta);
  const [fas, setFas] = useState<SchoolFacilities | null>(null);
  useEffect(() => { let on = true; api<{ fasilitas: SchoolFacilities }>(`/api/data/schools/${id}`).then((r) => { if (on) setFas(r.fasilitas); }, () => undefined); return () => { on = false; }; }, [id]);
  const school = data?.schools.find((s) => s.id === id);
  const metric = metrics.find((m) => m.school.id === id);
  const kelas = metric?.year?.perKelas ?? [];

  const crumbs = [{ label: "Beranda", href: "/dashboard" }, { label: "Data Sekolah", href: "/sekolah" }, { label: school?.nama ?? "Detail" }];
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading) return <div className="space-y-4"><Skeleton className="h-12 w-1/2" /><Skeleton className="h-64 w-full" /></div>;
  if (!school) return <EmptyState title="Sekolah tidak ditemukan" description="Data mungkin telah dihapus." action={<Button asChild variant="outline"><Link href="/sekolah">Kembali ke daftar</Link></Button>} />;

  const f = fas;
  const extra = [{ label: "Ruang kelas", c: f?.ruangKelas }, { label: "Perpustakaan", c: f?.perpustakaan }].flatMap((r) => (r.c ? [{ label: r.label, c: r.c }] : []));
  const rows = [...extra, ...FAS_ROWS.flatMap((r) => { const c = f?.detail[r.key as keyof SchoolFacilities["detail"]]; return c ? [{ label: r.label, c }] : []; })];
  const siswa = metric?.siswa ?? 0;
  const guru = metric?.guru ?? 0;
  const info: [string, string][] = [
    ["Nama", school.nama], ["NPSN", school.npsn ?? "Belum ada (dilengkapi lewat Pendataan Sekolah)"], ["Bentuk pendidikan", school.bentuk], ["Jenjang", school.jenjang], ["Status", school.status],
    ["Alamat", school.alamat || "-"], ["Kecamatan", school.kecamatan], ["Kelurahan", school.kelurahan ?? "-"], ["Kode pos", school.kodePos ?? "-"],
    ["Kepala sekolah", school.kepalaSekolah || "-"], ["Tahun berdiri", school.tahunBerdiri ? String(school.tahunBerdiri) : "-"], ["Telepon", school.telepon ?? "-"], ["Email", school.email ?? "-"],
  ];

  return (
    <>
      <PageHeader title={school.nama} description={`NPSN ${school.npsn ?? "belum ada"} · ${school.jenjang} · ${school.status}`} breadcrumb={crumbs}
        actions={<Button asChild variant="outline" size="sm"><Link href="/sekolah"><ArrowLeft /> Kembali</Link></Button>} />
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Peserta didik" value={formatNumber(siswa)} hint={`Laki-laki ${formatNumber(metric?.laki ?? 0)} · Perempuan ${formatNumber(metric?.perempuan ?? 0)}`} />
          <StatCard label="Guru" value={formatNumber(guru)} hint={`Rasio 1:${guru ? formatDecimal(siswa / guru) : "-"}`} />
          <StatCard label="Tenaga kependidikan" value={formatNumber(metric?.tendik ?? 0)} />
          <StatCard label="Rombongan belajar" value={formatNumber(metric?.rombel ?? 0)} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Identitas</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[10rem_1fr] gap-y-2 text-sm">
                {info.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>)}
                <dt className="text-muted-foreground">Akreditasi</dt>
                <dd><Badge variant={school.akreditasi === "A" ? "success" : school.akreditasi === "Belum" ? "warning" : "default"}>{school.akreditasi === "Belum" ? "Belum terakreditasi" : `Akreditasi ${school.akreditasi}`}</Badge>{school.tmtAkreditasi && <span className="ml-2 text-xs text-muted-foreground">sejak {formatDate(school.tmtAkreditasi)}</span>}</dd>
              </dl>
              {school.pendataanDisetujui ? <p className="mt-3"><Badge variant="success">Terverifikasi melalui pendataan sekolah · {formatDate(school.pendataanDisetujui)}</Badge></p> : <p className="mt-3 text-xs text-muted-foreground">Belum terverifikasi melalui Pendataan Sekolah. Sumber data: Dapodik.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Lokasi</CardTitle></CardHeader>
            <CardContent>
              {school.lat !== null && school.lng !== null ? (
                <><SchoolMap schools={[school]} height={288} zoom={15} center={[school.lat, school.lng]} /><p className="mt-2 text-xs text-muted-foreground">Koordinat {school.lat}, {school.lng}.</p></>
              ) : <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">Koordinat belum tersedia. Akan terisi dari formulir Pendataan Sekolah atau dapat diisi admin pada menu Data Sekolah.</p>}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader><CardTitle>Peserta didik per kelas (TA {ta})</CardTitle></CardHeader>
          <CardContent>
            {kelas.length === 0 ? <p className="text-sm text-muted-foreground">Rincian per kelas belum tersedia untuk sekolah ini.</p> : (
              <ReportTable rows={kelas} caption="Peserta didik per kelas" columns={[
                { header: "Kelas", value: (r) => r.kelas }, { header: "Laki-laki", align: "right", value: (r) => formatNumber(r.laki) },
                { header: "Perempuan", align: "right", value: (r) => formatNumber(r.perempuan) }, { header: "Jumlah", align: "right", value: (r) => formatNumber(r.laki + r.perempuan) },
              ]} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Fasilitas</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{!f ? "Memuat rincian fasilitas..." : <>{!f.ruangKelas && "Ruang kelas dan perpustakaan belum tersedia (menunggu hasil pendataan sekolah). "}Mebeler: {formatNumber(f.meja)} meja, {formatNumber(f.kursi)} kursi, {formatNumber(f.papanTulis)} papan tulis, {formatNumber(f.komputer)} komputer.</>}</p>
            {rows.length === 0 ? <p className="text-sm text-muted-foreground">Tidak ada data kondisi fasilitas.</p> : (
              <ReportTable rows={rows} caption="Kondisi fasilitas" columns={[
                { header: "Fasilitas", value: (r) => r.label }, { header: "Jumlah", align: "right", value: (r) => r.c.jumlah },
                { header: "Baik", align: "right", value: (r) => r.c.baik }, { header: "Rusak ringan", align: "right", value: (r) => r.c.rusakRingan },
                { header: "Rusak sedang", align: "right", value: (r) => r.c.rusakSedang }, { header: "Rusak berat", align: "right", value: (r) => r.c.rusakBerat }, { header: "Rusak total", align: "right", value: (r) => r.c.rusakTotal },
              ]} />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
