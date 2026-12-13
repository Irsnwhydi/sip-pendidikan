"use client";

import { useMemo, useState } from "react";
import { BarChartBase, COLORS, DonutChart, LineChartBase } from "@/components/charts";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChartCard } from "@/components/shared/ChartCard";
import { ErrorState } from "@/components/shared/ErrorState";
import { ReportTable } from "@/components/shared/ReportTable";
import { YearSelect } from "@/components/shared/YearSelect";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActiveYear, useEducationData, useMetrics } from "@/hooks/use-education-data";
import { facilityDamage, generateInsight, groupMetrics, totals, trendByYear } from "@/lib/analytics";
import { JENJANG_LIST } from "@/lib/constants";
import { formatDecimal, formatNumber } from "@/lib/format";

const TABS = [
  ["sebaran", "Persebaran Sekolah"], ["siswa", "Peserta Didik"], ["guru", "Tenaga Pendidik"], ["rasio", "Rasio Guru-Siswa"],
  ["kecamatan", "Antar Kecamatan"], ["tren", "Perkembangan"], ["negeriSwasta", "Negeri vs Swasta"], ["fasilitas", "Kebutuhan Fasilitas"],
] as const;

export default function AnalisisPage() {
  const active = useActiveYear();
  const [ta, setTa] = useState(active);
  const { data, loading, error, reload } = useEducationData();
  const rows = useMetrics(data, ta);

  const d = useMemo(() => {
    if (!data) return null;
    const kec = groupMetrics(rows, (m) => m.school.kecamatan);
    const perKec = kec.map((g) => ({ kecamatan: g.key, ...g.total, rasio: g.total.siswa / (g.total.guru || 1),
      ...Object.fromEntries(JENJANG_LIST.map((j) => [j, g.rows.filter((m) => m.school.jenjang === j).length])),
      ...facilityKec(g.rows.map((m) => m.school)) }));
    const perJenjang = JENJANG_LIST.map((j) => {
      const r = rows.filter((m) => m.school.jenjang === j); const t = totals(r);
      return { jenjang: j, ...t, rasio: t.siswa / (t.guru || 1), ambang: data.settings.ambangRasio[j] };
    });
    return { perKec, perJenjang, trend: trendByYear(data.schools, data.yearData, data.years, data.settings.tahunAjaranAktif), t: totals(rows), fd: facilityDamage(rows.map((m) => m.school)) };
  }, [data, rows]);

  const ins = (k: (typeof TABS)[number][0]) => (data && d ? generateInsight(k, { rows, settings: data.settings, trend: d.trend }) : []);
  const Insight = ({ k }: { k: (typeof TABS)[number][0] }) => (
    <Card className="border-primary/20 bg-primary-soft"><CardHeader className="pb-1"><CardTitle className="text-sm">Interpretasi dari data</CardTitle></CardHeader>
      <CardContent><ul className="list-disc space-y-1 pl-5 text-sm">{ins(k).map((s) => <li key={s}>{s}</li>)}</ul></CardContent></Card>
  );

  return (
    <>
      <PageHeader title="Analisis & Statistik" description="Delapan analisis berbasis data aktual pada tahun ajaran terpilih." breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Analisis" }]}
        actions={<><YearSelect value={ta} onChange={setTa} /></>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading || !d ? <Skeleton className="h-96 w-full" /> : (
        <Tabs defaultValue="sebaran">
          <TabsList>{TABS.map(([k, l]) => <TabsTrigger key={k} value={k}>{l}</TabsTrigger>)}</TabsList>

          <TabsContent value="sebaran" className="space-y-4">
            <Insight k="sebaran" />
            <ChartCard title="Sekolah per kecamatan menurut jenjang (stacked bar)"><BarChartBase data={d.perKec} xKey="kecamatan" series={JENJANG_LIST.map((j, i) => ({ key: j, label: j, color: Object.values(COLORS)[i], stackId: "s" }))} /></ChartCard>
          </TabsContent>

          <TabsContent value="siswa" className="space-y-4">
            <Insight k="siswa" />
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Peserta didik per jenjang (pie)"><DonutChart data={d.perJenjang.map((j) => ({ name: j.jenjang, value: j.siswa }))} /></ChartCard>
              <ChartCard title="Peserta didik per kecamatan"><BarChartBase data={d.perKec} xKey="kecamatan" series={[{ key: "laki", label: "Laki-laki", color: COLORS.c1, stackId: "g" }, { key: "perempuan", label: "Perempuan", color: COLORS.c3, stackId: "g" }]} /></ChartCard>
            </div>
          </TabsContent>

          <TabsContent value="guru" className="space-y-4">
            <Insight k="guru" />
            <ChartCard title="Guru dan tendik per kecamatan"><BarChartBase data={d.perKec} xKey="kecamatan" series={[{ key: "guru", label: "Guru", color: COLORS.c1 }, { key: "tendik", label: "Tendik", color: COLORS.c2 }]} /></ChartCard>
          </TabsContent>

          <TabsContent value="rasio" className="space-y-4">
            <Insight k="rasio" />
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Rasio siswa per guru vs ambang (jenjang)"><BarChartBase data={d.perJenjang.map((j) => ({ ...j, rasio: Number(j.rasio.toFixed(1)) }))} xKey="jenjang" series={[{ key: "rasio", label: "Rasio aktual", color: COLORS.c1 }, { key: "ambang", label: "Ambang", color: COLORS.c3 }]} /></ChartCard>
              <ChartCard title="Rasio per kecamatan"><BarChartBase data={d.perKec.map((k) => ({ ...k, rasio: Number(k.rasio.toFixed(1)) }))} xKey="kecamatan" series={[{ key: "rasio", label: "Siswa per guru", color: COLORS.c2 }]} /></ChartCard>
            </div>
          </TabsContent>

          <TabsContent value="kecamatan" className="space-y-4">
            <Insight k="kecamatan" />
            <Card><CardContent className="pt-5"><ReportTable rows={d.perKec} caption="Perbandingan antar kecamatan" columns={[
              { header: "Kecamatan", value: (r) => r.kecamatan }, { header: "Sekolah", align: "right", value: (r) => formatNumber(r.sekolah) }, { header: "Peserta didik", align: "right", value: (r) => formatNumber(r.siswa) },
              { header: "Guru", align: "right", value: (r) => formatNumber(r.guru) }, { header: "Rasio", align: "right", value: (r) => `1:${formatDecimal(r.rasio)}` }, { header: "Siswa per sekolah", align: "right", value: (r) => formatDecimal(r.siswa / (r.sekolah || 1)) },
            ]} /></CardContent></Card>
          </TabsContent>

          <TabsContent value="tren" className="space-y-4">
            <Insight k="tren" />
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Peserta didik (area)"><LineChartBase area data={d.trend} xKey="tahunAjaran" series={[{ key: "siswa", label: "Peserta didik", color: COLORS.c1 }]} /></ChartCard>
              <ChartCard title="Sekolah, guru, dan tendik (line)"><LineChartBase data={d.trend} xKey="tahunAjaran" series={[{ key: "guru", label: "Guru", color: COLORS.c2 }, { key: "tendik", label: "Tendik", color: COLORS.c3 }]} /></ChartCard>
            </div>
          </TabsContent>

          <TabsContent value="negeriSwasta" className="space-y-4">
            <Insight k="negeriSwasta" />
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Komposisi sekolah (pie)"><DonutChart data={[{ name: "Negeri", value: d.t.negeri }, { name: "Swasta", value: d.t.swasta }]} /></ChartCard>
              <ChartCard title="Negeri vs swasta per jenjang (stacked bar)"><BarChartBase data={d.perJenjang} xKey="jenjang" series={[{ key: "negeri", label: "Negeri", color: COLORS.c1, stackId: "n" }, { key: "swasta", label: "Swasta", color: COLORS.c3, stackId: "n" }]} /></ChartCard>
            </div>
          </TabsContent>

          <TabsContent value="fasilitas" className="space-y-4">
            <Insight k="fasilitas" />
            <ChartCard title="Kondisi fasilitas per kecamatan (lab, sanitasi, kantor)"><BarChartBase data={d.perKec} xKey="kecamatan" series={[{ key: "fasBaik", label: "Baik", color: COLORS.c2, stackId: "f" }, { key: "fasRusak", label: "Rusak", color: COLORS.c6, stackId: "f" }]} /></ChartCard>
            <p className="text-sm text-muted-foreground">Total {formatNumber(d.fd.jumlah)} unit dilaporkan; {formatNumber(d.fd.rusak)} rusak. Ruang kelas dan perpustakaan belum ada pada data sumber.</p>
          </TabsContent>
        </Tabs>
      )}
    </>
  );
}

function facilityKec(schools: Parameters<typeof facilityDamage>[0]) {
  const f = facilityDamage(schools);
  return { fasBaik: f.jumlah - f.rusak, fasRusak: f.rusak };
}
