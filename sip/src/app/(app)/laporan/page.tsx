"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReportDocument } from "@/components/modules/laporan/ReportDocument";
import { ErrorState } from "@/components/shared/ErrorState";
import { ExportMenu } from "@/components/shared/ExportMenu";
import { YearSelect } from "@/components/shared/YearSelect";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveYear, useEducationData, useMetrics } from "@/hooks/use-education-data";
import { JENJANG_LIST, KECAMATAN_LIST } from "@/lib/constants";
import type { ExportColumn } from "@/lib/export";
import { REPORT_TYPES, buildReport, type ReportType } from "@/lib/reports";

export default function LaporanPage() {
  const active = useActiveYear();
  const [ta, setTa] = useState(active);
  const [type, setType] = useState<ReportType>("sekolah");
  const [kec, setKec] = useState("");
  const [jen, setJen] = useState("");
  const { data, loading, error, reload } = useEducationData();
  const metrics = useMetrics(data, ta);

  const title = REPORT_TYPES.find(([k]) => k === type)![1];
  const report = useMemo(() => (data ? buildReport(type, { metrics, schools: data.schools, yearData: data.yearData, years: data.years, settings: data.settings, tahunAjaran: ta, kecamatan: kec, jenjang: jen }) : null), [data, metrics, type, ta, kec, jen]);
  const cols: ExportColumn<(string | number)[]>[] = (report?.headers ?? []).map((h, i) => ({ header: h, value: (r) => r[i] }));
  const nomor = `___/LAP-${type.toUpperCase()}/${data?.settings.instansi.kodeSurat || "DISDIKBUD"}/${ta.slice(0, 4)}`;
  const filters = [kec, jen].filter(Boolean).join(", ");

  return (
    <>
      <PageHeader noPrint title="Laporan & Dokumen" description="Pratinjau dokumen resmi, cetak A4, ekspor PDF dan Excel." breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Laporan" }]}
        actions={<>{report && <ExportMenu rows={[...report.rows, ...(report.total ? [report.total] : [])]} columns={cols} fileName={`laporan-${type}`} title={title} landscape={report.headers.length > 6} />}</>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-5">
          <Card className="no-print"><CardContent className="flex flex-col gap-3 pt-5 lg:flex-row lg:items-end">
            <div className="space-y-1.5"><Label htmlFor="jenis" className="text-xs text-muted-foreground">Jenis laporan</Label>
              <NativeSelect id="jenis" value={type} onChange={(e) => setType(e.target.value as ReportType)} className="min-w-60">{REPORT_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</NativeSelect></div>
            <YearSelect value={ta} onChange={setTa} label="Periode" id="periode" />
            <div className="space-y-1.5"><Label htmlFor="lap-kec" className="text-xs text-muted-foreground">Kecamatan</Label>
              <NativeSelect id="lap-kec" value={kec} onChange={(e) => setKec(e.target.value)}><option value="">Semua</option>{KECAMATAN_LIST.map((k) => <option key={k}>{k}</option>)}</NativeSelect></div>
            <div className="space-y-1.5"><Label htmlFor="lap-jen" className="text-xs text-muted-foreground">Jenjang</Label>
              <NativeSelect id="lap-jen" value={jen} onChange={(e) => setJen(e.target.value)}><option value="">Semua</option>{JENJANG_LIST.map((k) => <option key={k}>{k}</option>)}</NativeSelect></div>
          </CardContent></Card>
          {loading || !report ? <Skeleton className="h-96 w-full" /> : <ReportDocument title={title} periode={ta} filters={filters} data={report} nomor={nomor} instansi={data!.settings.instansi} />}
        </div>
      )}
    </>
  );
}
