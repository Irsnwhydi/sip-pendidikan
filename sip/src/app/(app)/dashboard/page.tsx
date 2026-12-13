"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpenCheck, Building2, GraduationCap, Landmark, Layers, MapPin, School, Users } from "lucide-react";
import { BarChartBase, COLORS, DonutChart, LineChartBase } from "@/components/charts";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChartCard } from "@/components/shared/ChartCard";
import { ErrorState } from "@/components/shared/ErrorState";
import { ReportTable } from "@/components/shared/ReportTable";
import { StatCard } from "@/components/shared/StatCard";
import { YearSelect } from "@/components/shared/YearSelect";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { useActiveYear, useEducationData, useMetrics } from "@/hooks/use-education-data";
import { facilityDamage, generateInsight, groupMetrics, totals, trendByYear } from "@/lib/analytics";
import { JENJANG_LIST, KECAMATAN_LIST } from "@/lib/constants";
import { formatDecimal, formatNumber, formatPercent } from "@/lib/format";
import { perluDiperiksa, usePendataanStore } from "@/stores/pendataan-store";

export default function DashboardPage() {
  const active = useActiveYear();
  const [ta, setTa] = useState(active);
  const { data, loading, error, reload } = useEducationData();
  const metrics = useMetrics(data, ta);
  const counts = usePendataanStore((s) => s.counts);

  const calc = useMemo(() => {
    if (!data) return null;
    const t = totals(metrics);
    const perJenjang = JENJANG_LIST.map((j) => {
      const r = metrics.filter((m) => m.school.jenjang === j);
      const tt = totals(r);
      return { jenjang: j, sekolah: tt.sekolah, siswa: tt.siswa, guru: tt.guru, tendik: tt.tendik, negeri: tt.negeri, swasta: tt.swasta };
    });
    const perKec = groupMetrics(metrics, (m) => m.school.kecamatan).map((g) => ({ kecamatan: g.key, ...g.total }));
    const trend = trendByYear(data.schools, data.yearData, data.years, data.settings.tahunAjaranAktif);
    const fd = facilityDamage(metrics.map((m) => m.school));
    const akredBaik = metrics.filter((m) => m.school.akreditasi === "A" || m.school.akreditasi === "B").length;
    return { t, perJenjang, perKec, trend, fd, akredBaik };
  }, [data, metrics]);

  const insight = data && calc ? [
    ...generateInsight("sebaran", { rows: metrics, settings: data.settings }),
    ...generateInsight("siswa", { rows: metrics, settings: data.settings }),
    ...generateInsight("rasio", { rows: metrics, settings: data.settings }),
  ] : [];

  const t = calc?.t;
  const ld = loading || !calc;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Ringkasan kondisi pendidikan · ${siteConfig.agency}`}
        breadcrumb={[{ label: "Beranda" }, { label: "Dashboard" }]}
        actions={<><YearSelect value={ta} onChange={setTa} /></>}
      />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-6">
          <section aria-label="Statistik utama" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard loading={ld} icon={School} label="Satuan pendidikan" value={formatNumber(t?.sekolah ?? 0)} />
            <StatCard loading={ld} icon={Landmark} label="Sekolah negeri" value={formatNumber(t?.negeri ?? 0)} />
            <StatCard loading={ld} icon={Building2} label="Sekolah swasta" value={formatNumber(t?.swasta ?? 0)} />
            <StatCard loading={ld} icon={GraduationCap} label="Peserta didik" value={formatNumber(t?.siswa ?? 0)} hint={`TA ${ta}`} />
            <StatCard loading={ld} icon={Users} label="Tenaga pendidik" value={formatNumber(t?.guru ?? 0)} />
            <StatCard loading={ld} icon={BookOpenCheck} label="Tenaga kependidikan" value={formatNumber(t?.tendik ?? 0)} />
            <StatCard loading={ld} icon={MapPin} label="Kecamatan" value={formatNumber(calc?.perKec.length ?? KECAMATAN_LIST.length)} />
            <StatCard loading={ld} icon={Layers} label="Jenjang" value={formatNumber(JENJANG_LIST.length)} />
          </section>

          <Card>
            <CardHeader><CardTitle>Ringkasan kondisi pendidikan</CardTitle><CardDescription>Disusun otomatis dari data pada tahun ajaran terpilih.</CardDescription></CardHeader>
            <CardContent>
              {ld ? <Skeleton className="h-16 w-full" /> : <ul className="list-disc space-y-1 pl-5 text-sm">{insight.map((s) => <li key={s}>{s}</li>)}</ul>}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Satuan pendidikan per jenjang" loading={ld}>
              <BarChartBase data={calc?.perJenjang ?? []} xKey="jenjang" series={[{ key: "sekolah", label: "Sekolah", color: COLORS.c1 }]} />
            </ChartCard>
            <ChartCard title="Satuan pendidikan per status" loading={ld}>
              <DonutChart data={[{ name: "Negeri", value: t?.negeri ?? 0 }, { name: "Swasta", value: t?.swasta ?? 0 }]} />
            </ChartCard>
            <ChartCard title="Satuan pendidikan per kecamatan" loading={ld}>
              <BarChartBase data={calc?.perKec ?? []} xKey="kecamatan" series={[{ key: "sekolah", label: "Sekolah", color: COLORS.c2 }]} />
            </ChartCard>
            <ChartCard title="Peserta didik per jenjang" loading={ld}>
              <BarChartBase data={calc?.perJenjang ?? []} xKey="jenjang" series={[{ key: "siswa", label: "Peserta didik", color: COLORS.c4 }]} />
            </ChartCard>
            <ChartCard title="Tenaga pendidik dan kependidikan per jenjang" loading={ld}>
              <BarChartBase data={calc?.perJenjang ?? []} xKey="jenjang" series={[{ key: "guru", label: "Guru", color: COLORS.c1 }, { key: "tendik", label: "Tendik", color: COLORS.c3 }]} />
            </ChartCard>
            <ChartCard title="Negeri vs swasta per jenjang" loading={ld}>
              <BarChartBase data={calc?.perJenjang ?? []} xKey="jenjang" series={[{ key: "negeri", label: "Negeri", color: COLORS.c1, stackId: "a" }, { key: "swasta", label: "Swasta", color: COLORS.c3, stackId: "a" }]} />
            </ChartCard>
            <ChartCard title="Tren per tahun ajaran" loading={ld} className="lg:col-span-2">
              {(calc?.trend.length ?? 0) < 2 ? <p className="py-10 text-center text-sm text-muted-foreground">Data baru tersedia untuk satu tahun ajaran. Grafik tren akan tampil setelah data tahun ajaran berikutnya dimuat.</p> : <LineChartBase data={calc?.trend ?? []} xKey="tahunAjaran" series={[{ key: "siswa", label: "Peserta didik", color: COLORS.c1 }]} />}
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Statistik wilayah</CardTitle></CardHeader>
              <CardContent>
                {ld ? <Skeleton className="h-40 w-full" /> : (
                  <ReportTable
                    caption="Statistik per kecamatan"
                    rows={calc.perKec}
                    columns={[
                      { header: "Kecamatan", value: (r) => r.kecamatan },
                      { header: "Sekolah", align: "right", value: (r) => formatNumber(r.sekolah) },
                      { header: "Peserta didik", align: "right", value: (r) => formatNumber(r.siswa) },
                      { header: "Guru", align: "right", value: (r) => formatNumber(r.guru) },
                      { header: "Rasio siswa:guru", align: "right", value: (r) => (r.guru ? `1:${formatDecimal(r.siswa / r.guru)}` : "-") },
                    ]}
                  />
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Indikator kondisi pendidikan</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                {ld ? <Skeleton className="h-32 w-full" /> : (
                  <>
                    <Indicator label="Rasio siswa:guru rata-rata" value={`1:${formatDecimal((t?.siswa ?? 0) / (t?.guru || 1))}`} />
                    <Indicator label="Sekolah terakreditasi A/B" value={formatPercent((calc.akredBaik / (t?.sekolah || 1)) * 100)} />
                    <Indicator label="Fasilitas rusak (lab, sanitasi, kantor)" value={formatPercent((calc.fd.rusak / (calc.fd.jumlah || 1)) * 100)} />
                    <Indicator label="Peserta didik perempuan" value={formatPercent(((t?.perempuan ?? 0) / (t?.siswa || 1)) * 100)} />
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Pendataan sekolah</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center justify-between border-b pb-2"><span className="text-muted-foreground">Menunggu pemeriksaan admin</span><span className="font-semibold tabular-nums">{formatNumber(perluDiperiksa(counts))}</span></div>
                <div className="flex items-center justify-between border-b pb-2"><span className="text-muted-foreground">Sedang diisi / menunggu pengisian</span><span className="font-semibold tabular-nums">{formatNumber((counts["Sedang Diisi"] ?? 0) + (counts["Menunggu Pengisian"] ?? 0))}</span></div>
                <div className="flex items-center justify-between border-b pb-2"><span className="text-muted-foreground">Perlu perbaikan</span><span className="font-semibold tabular-nums">{formatNumber(counts["Perlu Perbaikan"] ?? 0)}</span></div>
                <div className="flex items-center justify-between"><span className="text-muted-foreground">Disetujui</span><span className="font-semibold tabular-nums">{formatNumber(counts["Disetujui"] ?? 0)}</span></div>
                <Button asChild variant="outline" size="sm" className="mt-2"><Link href="/pendataan">Buka Pendataan Sekolah</Link></Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Info pembaruan data</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm text-neutral-800">
                <p>Sumber utama: rekap Data Pokok Pendidikan (Dapodik) per satuan pendidikan, tahun ajaran {data?.settings.tahunAjaranAktif}.</p>
                <p>{formatNumber(data?.schools.filter((s) => s.pendataanDisetujui).length ?? 0)} dari {formatNumber(data?.schools.length ?? 0)} sekolah telah terverifikasi melalui Pendataan Sekolah.</p>
                <p>NPSN, kelurahan, koordinat, dan rincian ASN/non-ASN terisi seiring sekolah mengirim formulir yang disetujui.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function Indicator({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-3 border-b pb-2 last:border-0"><span className="text-muted-foreground">{label}</span><span className="font-semibold tabular-nums">{value}</span></div>;
}
