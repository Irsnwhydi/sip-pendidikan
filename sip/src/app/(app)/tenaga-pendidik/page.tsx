"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, BadgeCheck, BookOpenCheck, Users } from "lucide-react";
import { BarChartBase, COLORS } from "@/components/charts";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChartCard } from "@/components/shared/ChartCard";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { ExportMenu } from "@/components/shared/ExportMenu";
import { FilterBar } from "@/components/shared/FilterBar";
import { ReportTable } from "@/components/shared/ReportTable";
import { StatCard } from "@/components/shared/StatCard";
import { YearSelect } from "@/components/shared/YearSelect";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveYear, useEducationData, useMetrics } from "@/hooks/use-education-data";
import { groupMetrics, isOverThreshold, totals, type SchoolMetric } from "@/lib/analytics";
import { JENJANG_LIST, KECAMATAN_LIST } from "@/lib/constants";
import type { ExportColumn } from "@/lib/export";
import { formatDecimal, formatNumber } from "@/lib/format";
import type { AppSettings, Jenjang } from "@/types";

const rasioText = (siswa: number, guru: number) => (guru ? `1:${formatDecimal(siswa / guru)}` : "-");

export default function TenagaPendidikPage() {
  const active = useActiveYear();
  const [ta, setTa] = useState(active);
  const [f, setF] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const { data, loading, error, reload } = useEducationData();
  const all = useMetrics(data, ta);
  const settings = data?.settings as AppSettings | undefined;

  const rows = useMemo(() => all.filter((m) => (!f.jenjang || m.school.jenjang === f.jenjang) && (!f.kecamatan || m.school.kecamatan === f.kecamatan) && (!search || m.school.nama.toLowerCase().includes(search.toLowerCase()))), [all, f, search]);
  const t = totals(rows);
  const over = useMemo(() => (settings ? rows.filter((m) => isOverThreshold(m.siswa, m.guru, m.school.jenjang, settings)) : []), [rows, settings]);
  const perKec = groupMetrics(rows, (m) => m.school.kecamatan).map((g) => ({ kecamatan: g.key, ...g.total }));
  const perJenjang = JENJANG_LIST.map((j) => ({ jenjang: j, ...totals(rows.filter((m) => m.school.jenjang === j)) }));

  const exportCols: ExportColumn<SchoolMetric>[] = [
    { header: "Sekolah", value: (m) => m.school.nama }, { header: "Jenjang", value: (m) => m.school.jenjang }, { header: "Kecamatan", value: (m) => m.school.kecamatan },
    { header: "Peserta Didik", value: (m) => m.siswa }, { header: "Guru", value: (m) => m.guru }, { header: "Tendik", value: (m) => m.tendik }, { header: "Rasio", value: (m) => rasioText(m.siswa, m.guru) },
  ];
  const columns = useMemo<ColumnDef<SchoolMetric, unknown>[]>(() => [
    { id: "nama", header: "Sekolah", accessorFn: (m) => m.school.nama },
    { id: "jenjang", header: "Jenjang", accessorFn: (m) => m.school.jenjang },
    { id: "kecamatan", header: "Kecamatan", accessorFn: (m) => m.school.kecamatan },
    { id: "siswa", header: "Peserta Didik", accessorFn: (m) => m.siswa, cell: ({ getValue }) => formatNumber(getValue() as number) },
    { id: "guru", header: "Guru", accessorFn: (m) => m.guru },
    { id: "tendik", header: "Tendik", accessorFn: (m) => m.tendik },
    { id: "rasio", header: "Rasio", accessorFn: (m) => (m.guru ? m.siswa / m.guru : 9999), cell: ({ row }) => rasioText(row.original.siswa, row.original.guru) },
    { id: "status", header: "Status", enableSorting: false, cell: ({ row }) => settings && isOverThreshold(row.original.siswa, row.original.guru, row.original.school.jenjang, settings)
      ? <Badge variant="danger"><AlertTriangle className="h-3 w-3" /> Di atas ambang</Badge> : <Badge variant="success">Sesuai</Badge> },
  ], [settings]);

  return (
    <>
      <PageHeader title="Tenaga Pendidik" description="Guru, tenaga kependidikan, dan rasio siswa:guru." breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Tenaga Pendidik" }]}
        actions={<><YearSelect value={ta} onChange={setTa} /><ExportMenu rows={rows} columns={exportCols} fileName="tenaga-pendidik" title={`Rekap Tenaga Pendidik TA ${ta}`} landscape /></>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-6">
          <div className="no-print rounded-lg border bg-card p-4">
            <FilterBar search={search} onSearch={setSearch} searchPlaceholder="Cari nama sekolah..." fields={[{ key: "jenjang", label: "Jenjang", options: JENJANG_LIST }, { key: "kecamatan", label: "Kecamatan", options: KECAMATAN_LIST }]} values={f} onChange={(k, v) => setF((s) => ({ ...s, [k]: v }))} onReset={() => { setF({}); setSearch(""); }} />
          </div>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan">
            <StatCard loading={loading} icon={Users} label="Guru" value={formatNumber(t.guru)} hint={`ASN ${formatNumber(t.guruASN)} · Non-ASN ${formatNumber(t.guruNonASN)} (dari ${formatNumber(t.splitSekolah)} sekolah yang telah mendata)`} />
            <StatCard loading={loading} icon={BookOpenCheck} label="Tenaga kependidikan" value={formatNumber(t.tendik)} />
            <StatCard loading={loading} icon={BadgeCheck} label="Guru bersertifikat pendidik" value={formatNumber(t.sertifikasi)} />
            <StatCard loading={loading} icon={AlertTriangle} label="Sekolah di atas ambang rasio" value={formatNumber(over.length)} hint={`Rasio rata-rata ${rasioText(t.siswa, t.guru)}`} />
          </section>
          <Card>
            <CardHeader><CardTitle>Ambang rasio siswa:guru</CardTitle><CardDescription>Asumsi dapat diubah di Pengaturan. Sekolah ditandai bila melampaui ambang jenjangnya.</CardDescription></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {settings && (Object.keys(settings.ambangRasio) as Jenjang[]).map((j) => <Badge key={j} variant="info">{j}: 1:{settings.ambangRasio[j]}</Badge>)}
            </CardContent>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Guru vs peserta didik per kecamatan" loading={loading}>
              <BarChartBase data={perKec} xKey="kecamatan" series={[{ key: "guru", label: "Guru", color: COLORS.c1 }, { key: "tendik", label: "Tendik", color: COLORS.c3 }]} />
            </ChartCard>
            <ChartCard title="Distribusi guru per jenjang" description="ASN/non-ASN hanya dari sekolah yang telah mengirim formulir pendataan" loading={loading}>
              <BarChartBase data={perJenjang} xKey="jenjang" series={[{ key: "guruASN", label: "ASN (PNS/PPPK)", color: COLORS.c1, stackId: "g" }, { key: "guruNonASN", label: "Non-ASN", color: COLORS.c2, stackId: "g" }]} />
            </ChartCard>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardHeader><CardTitle>Rasio per kecamatan</CardTitle></CardHeader><CardContent>
              <ReportTable rows={perKec} total={{ kecamatan: "Total", ...t }} caption="Rasio per kecamatan" columns={[
                { header: "Kecamatan", value: (r) => r.kecamatan }, { header: "Peserta didik", align: "right", value: (r) => formatNumber(r.siswa) },
                { header: "Guru", align: "right", value: (r) => formatNumber(r.guru) }, { header: "Rasio", align: "right", value: (r) => rasioText(r.siswa, r.guru) },
              ]} />
            </CardContent></Card>
            <Card><CardHeader><CardTitle>Rasio per jenjang</CardTitle></CardHeader><CardContent>
              <ReportTable rows={perJenjang} caption="Rasio per jenjang" columns={[
                { header: "Jenjang", value: (r) => r.jenjang }, { header: "Guru", align: "right", value: (r) => formatNumber(r.guru) }, { header: "Rasio", align: "right", value: (r) => rasioText(r.siswa, r.guru) },
                { header: "Ambang", align: "right", value: (r) => (settings ? `1:${settings.ambangRasio[r.jenjang]}` : "-") },
                { header: "Keterangan", render: (r) => (settings && r.guru && r.siswa / r.guru > settings.ambangRasio[r.jenjang] ? <Badge variant="danger">Di atas ambang</Badge> : <Badge variant="success">Sesuai</Badge>), value: () => "" },
              ]} />
            </CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>Daftar satuan pendidikan</CardTitle></CardHeader><CardContent><DataTable columns={columns} data={rows} loading={loading} /></CardContent></Card>
        </div>
      )}
    </>
  );
}
