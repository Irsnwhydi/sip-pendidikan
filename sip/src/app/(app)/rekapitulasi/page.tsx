"use client";

import { useMemo, useState } from "react";
import { BarChartBase, COLORS } from "@/components/charts";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChartCard } from "@/components/shared/ChartCard";
import { ErrorState } from "@/components/shared/ErrorState";
import { ExportMenu } from "@/components/shared/ExportMenu";
import { FilterBar } from "@/components/shared/FilterBar";
import { ReportTable } from "@/components/shared/ReportTable";
import { StatCard } from "@/components/shared/StatCard";
import { YearSelect } from "@/components/shared/YearSelect";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveYear, useEducationData, useMetrics } from "@/hooks/use-education-data";
import { buildMetrics, groupMetrics, totals, type Totals } from "@/lib/analytics";
import { JENJANG_LIST, KECAMATAN_LIST, STATUS_SEKOLAH_LIST } from "@/lib/constants";
import type { ExportColumn } from "@/lib/export";
import { formatDecimal, formatNumber } from "@/lib/format";

type Row = { nama: string } & Totals;
const DIMENSI = ["Kecamatan", "Kelurahan", "Jenjang", "Status sekolah", "Tahun ajaran"] as const;
type Dimensi = (typeof DIMENSI)[number];

export default function RekapitulasiPage() {
  const active = useActiveYear();
  const [ta, setTa] = useState(active);
  const [dim, setDim] = useState<Dimensi>("Kecamatan");
  const [f, setF] = useState<Record<string, string>>({});
  const { data, loading, error, reload } = useEducationData();
  const base = useMetrics(data, ta);

  const rows: Row[] = useMemo(() => {
    if (!data) return [];
    const flt = (m: (typeof base)[number]) => (!f.jenjang || m.school.jenjang === f.jenjang) && (!f.kecamatan || m.school.kecamatan === f.kecamatan) && (!f.status || m.school.status === f.status);
    if (dim === "Tahun ajaran") {
      return data.years.map((y: string) => ({ nama: y, ...totals(buildMetrics(data.schools, data.yearData, y, y === data.settings.tahunAjaranAktif).filter(flt)) }));
    }
    const sel = base.filter(flt);
    const key = { Kecamatan: (m: (typeof base)[number]) => m.school.kecamatan, Kelurahan: (m: (typeof base)[number]) => (m.school.kelurahan ? `${m.school.kecamatan} — ${m.school.kelurahan}` : `${m.school.kecamatan} — (kelurahan belum terisi)`), Jenjang: (m: (typeof base)[number]) => m.school.jenjang, "Status sekolah": (m: (typeof base)[number]) => m.school.status }[dim];
    return groupMetrics(sel, key).map((g) => ({ nama: g.key, ...g.total }));
  }, [data, base, dim, f]);

  const grand = useMemo(() => rows.reduce<Totals>((a, r) => {
    const o = { ...a } as Totals;
    (Object.keys(o) as (keyof Totals)[]).forEach((k) => { o[k] = a[k] + r[k]; });
    return o;
  }, totals([])), [rows]);

  const rasio = (r: Totals) => (r.guru ? `1:${formatDecimal(r.siswa / r.guru)}` : "-");
  const cols: ExportColumn<Row>[] = [
    { header: dim, value: (r) => r.nama }, { header: "Sekolah", value: (r) => r.sekolah }, { header: "Negeri", value: (r) => r.negeri }, { header: "Swasta", value: (r) => r.swasta },
    { header: "Rombel", value: (r) => r.rombel }, { header: "Laki-laki", value: (r) => r.laki }, { header: "Perempuan", value: (r) => r.perempuan }, { header: "Peserta Didik", value: (r) => r.siswa },
    { header: "Guru", value: (r) => r.guru }, { header: "Tendik", value: (r) => r.tendik }, { header: "Rasio", value: (r) => rasio(r) },
  ];
  const fmt = cols.map((c, i) => ({ ...c, align: (i === 0 ? "left" : "right") as "left" | "right", value: (r: Row) => (typeof c.value(r) === "number" ? formatNumber(c.value(r) as number) : c.value(r)) }));
  const totalRow: Row = { nama: "Total", ...grand };

  return (
    <>
      <PageHeader title="Rekapitulasi Pendidikan" description="Rekap data per wilayah, jenjang, status sekolah, dan tahun ajaran." breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Rekapitulasi" }]}
        actions={<>{dim !== "Tahun ajaran" && <YearSelect value={ta} onChange={setTa} />}<ExportMenu rows={[...rows, totalRow]} columns={cols} fileName="rekapitulasi" title={`Rekapitulasi per ${dim} TA ${ta}`} landscape /></>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-6">
          <div className="no-print flex flex-col gap-3 rounded-lg border bg-card p-4 lg:flex-row lg:items-end">
            <div className="space-y-1.5"><Label htmlFor="dim" className="text-xs text-muted-foreground">Rekap berdasarkan</Label>
              <NativeSelect id="dim" value={dim} onChange={(e) => setDim(e.target.value as Dimensi)} className="min-w-44">{DIMENSI.map((d) => <option key={d}>{d}</option>)}</NativeSelect></div>
            <FilterBar fields={[{ key: "kecamatan", label: "Kecamatan", options: KECAMATAN_LIST }, { key: "jenjang", label: "Jenjang", options: JENJANG_LIST }, { key: "status", label: "Status sekolah", options: STATUS_SEKOLAH_LIST }]} values={f} onChange={(k, v) => setF((s) => ({ ...s, [k]: v }))} onReset={() => setF({})} />
          </div>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan">
            <StatCard loading={loading} label="Satuan pendidikan" value={formatNumber(grand.sekolah)} />
            <StatCard loading={loading} label="Peserta didik" value={formatNumber(grand.siswa)} />
            <StatCard loading={loading} label="Guru" value={formatNumber(grand.guru)} />
            <StatCard loading={loading} label="Rasio siswa:guru" value={rasio(grand)} />
          </section>
          <ChartCard title={`Perbandingan per ${dim.toLowerCase()}`} loading={loading}>
            <BarChartBase data={rows} xKey="nama" height={320} series={[{ key: "siswa", label: "Peserta didik", color: COLORS.c1 }, { key: "guru", label: "Guru", color: COLORS.c3 }]} />
          </ChartCard>
          <Card>
            <CardHeader><CardTitle>Tabel rekapitulasi per {dim.toLowerCase()}</CardTitle></CardHeader>
            <CardContent>{loading ? <Skeleton className="h-48 w-full" /> : <ReportTable rows={rows} total={totalRow} columns={fmt} caption="Rekapitulasi pendidikan" />}</CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
