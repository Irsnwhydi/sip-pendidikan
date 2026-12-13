"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { GraduationCap, School, User, UserRound } from "lucide-react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveYear, useEducationData, useMetrics } from "@/hooks/use-education-data";
import { groupMetrics, totals, type SchoolMetric } from "@/lib/analytics";
import { JENJANG_LIST, KECAMATAN_LIST } from "@/lib/constants";
import type { ExportColumn } from "@/lib/export";
import { formatNumber, formatPercent } from "@/lib/format";

const GENDER = ["Laki-laki", "Perempuan"] as const;

export default function PesertaDidikPage() {
  const active = useActiveYear();
  const [ta, setTa] = useState(active);
  const [f, setF] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const { data, loading, error, reload } = useEducationData();
  const all = useMetrics(data, ta);

  const gender = f.gender;
  const rows = useMemo(() => all.filter((m) =>
    (!f.jenjang || m.school.jenjang === f.jenjang) && (!f.kecamatan || m.school.kecamatan === f.kecamatan) &&
    (!f.kelurahan || m.school.kelurahan === f.kelurahan) && (!search || m.school.nama.toLowerCase().includes(search.toLowerCase())),
  ), [all, f, search]);
  const t = totals(rows);
  const shown = gender === "Laki-laki" ? t.laki : gender === "Perempuan" ? t.perempuan : t.siswa;

  const perJenjang = JENJANG_LIST.map((j) => ({ jenjang: j, ...totals(rows.filter((m) => m.school.jenjang === j)) }));
  const perKec = groupMetrics(rows, (m) => m.school.kecamatan).map((g) => ({ kecamatan: g.key, ...g.total }));
  const kelas = useMemo(() => {
    const map = new Map<string, { kelas: string; laki: number; perempuan: number }>();
    for (const m of rows) for (const k of m.year?.perKelas ?? []) {
      const e = map.get(k.kelas) ?? { kelas: k.kelas, laki: 0, perempuan: 0 };
      e.laki += k.laki; e.perempuan += k.perempuan; map.set(k.kelas, e);
    }
    return [...map.values()].sort((a, b) => a.kelas.localeCompare(b.kelas, "id", { numeric: true }));
  }, [rows]);
  const kelurahanList = useMemo(() => [...new Set(all.filter((m) => !f.kecamatan || m.school.kecamatan === f.kecamatan).map((m) => m.school.kelurahan).filter((k): k is string => !!k))].sort(), [all, f.kecamatan]);

  const exportCols: ExportColumn<SchoolMetric>[] = [
    { header: "Sekolah", value: (m) => m.school.nama }, { header: "Jenjang", value: (m) => m.school.jenjang }, { header: "Kecamatan", value: (m) => m.school.kecamatan },
    { header: "Kelurahan", value: (m) => m.school.kelurahan ?? "-" }, { header: "Laki-laki", value: (m) => m.laki }, { header: "Perempuan", value: (m) => m.perempuan }, { header: "Jumlah", value: (m) => m.siswa },
  ];
  const columns = useMemo<ColumnDef<SchoolMetric, unknown>[]>(() => [
    { id: "nama", header: "Sekolah", accessorFn: (m) => m.school.nama },
    { id: "jenjang", header: "Jenjang", accessorFn: (m) => m.school.jenjang },
    { id: "kecamatan", header: "Kecamatan", accessorFn: (m) => m.school.kecamatan },
    { id: "kelurahan", header: "Kelurahan", accessorFn: (m) => m.school.kelurahan ?? "-" },
    { id: "laki", header: "Laki-laki", accessorFn: (m) => m.laki, cell: ({ getValue }) => formatNumber(getValue() as number) },
    { id: "perempuan", header: "Perempuan", accessorFn: (m) => m.perempuan, cell: ({ getValue }) => formatNumber(getValue() as number) },
    { id: "siswa", header: "Jumlah", accessorFn: (m) => m.siswa, cell: ({ getValue }) => <strong>{formatNumber(getValue() as number)}</strong> },
  ], []);

  return (
    <>
      <PageHeader title="Peserta Didik" description="Rekapitulasi dan statistik peserta didik." breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Peserta Didik" }]}
        actions={<><YearSelect value={ta} onChange={setTa} /><ExportMenu rows={rows} columns={exportCols} fileName={`peserta-didik-${ta.replace("/", "-")}`} title={`Rekap Peserta Didik TA ${ta}`} landscape /></>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-6">
          <div className="no-print rounded-lg border bg-card p-4">
            <FilterBar search={search} onSearch={setSearch} searchPlaceholder="Cari nama sekolah..."
              fields={[
                { key: "jenjang", label: "Jenjang", options: JENJANG_LIST },
                { key: "kecamatan", label: "Kecamatan", options: KECAMATAN_LIST },
                { key: "kelurahan", label: "Kelurahan", options: kelurahanList },
                { key: "gender", label: "Jenis kelamin", options: GENDER },
              ]}
              values={f} onChange={(k, v) => setF((s) => ({ ...s, [k]: v, ...(k === "kecamatan" ? { kelurahan: "" } : {}) }))}
              onReset={() => { setF({}); setSearch(""); }} />
          </div>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan">
            <StatCard loading={loading} icon={GraduationCap} label="Peserta didik aktif" value={formatNumber(shown)} />
            <StatCard loading={loading} icon={User} label="Laki-laki" value={formatNumber(t.laki)} hint={formatPercent((t.laki / (t.siswa || 1)) * 100)} />
            <StatCard loading={loading} icon={UserRound} label="Perempuan" value={formatNumber(t.perempuan)} hint={formatPercent((t.perempuan / (t.siswa || 1)) * 100)} />
            <StatCard loading={loading} icon={School} label="Satuan pendidikan" value={formatNumber(t.sekolah)} />
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Per jenjang (laki-laki vs perempuan)" loading={loading}>
              <BarChartBase data={perJenjang} xKey="jenjang" series={[{ key: "laki", label: "Laki-laki", color: COLORS.c1, stackId: "g" }, { key: "perempuan", label: "Perempuan", color: COLORS.c3, stackId: "g" }]} />
            </ChartCard>
            <ChartCard title="Per kecamatan" loading={loading}>
              <BarChartBase data={perKec} xKey="kecamatan" series={[{ key: "siswa", label: "Peserta didik", color: COLORS.c2 }]} />
            </ChartCard>
          </div>
          <Card>
            <CardHeader><CardTitle>Perubahan status peserta didik (TA {ta})</CardTitle></CardHeader>
            <CardContent><dl className="grid gap-3 text-sm sm:grid-cols-4">
              {[["Peserta didik baru", t.baru], ["Mutasi", t.mutasi], ["Lulus", t.lulus], ["Putus sekolah", t.putus]].map(([k, v]) => <div key={String(k)}><dt className="text-muted-foreground">{k}</dt><dd className="text-xl font-semibold tabular-nums">{formatNumber(Number(v))}</dd></div>)}
            </dl><p className="mt-2 text-xs text-muted-foreground">Sumber: rekap Dapodik dan formulir Pendataan Sekolah yang disetujui; rincian jenis kelamin tidak tersedia untuk status ini.</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Detail statistik per kelas</CardTitle></CardHeader>
            <CardContent>
              <ReportTable caption="Peserta didik per kelas" rows={kelas} total={{ kelas: "Total", laki: t.laki, perempuan: t.perempuan }} columns={[
                { header: "Kelas", value: (r) => r.kelas }, { header: "Laki-laki", align: "right", value: (r) => formatNumber(r.laki) },
                { header: "Perempuan", align: "right", value: (r) => formatNumber(r.perempuan) }, { header: "Jumlah", align: "right", value: (r) => formatNumber(r.laki + r.perempuan) },
              ]} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Rekap per satuan pendidikan</CardTitle></CardHeader>
            <CardContent><DataTable columns={columns} data={rows} loading={loading} globalFilter="" /></CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
