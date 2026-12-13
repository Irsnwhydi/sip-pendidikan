"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { RefreshCw, Send, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EventList } from "@/components/modules/pendataan/EventList";
import { FormManageDialog } from "@/components/modules/pendataan/FormManageDialog";
import { StatusPendataanBadge } from "@/components/modules/pendataan/StatusPendataanBadge";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { FilterBar } from "@/components/shared/FilterBar";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAsync } from "@/hooks/use-async";
import { JENJANG_LIST, KECAMATAN_LIST } from "@/lib/constants";
import { EVENT_META, type EventGroup } from "@/lib/pendataan-events";
import { formatDateTime, formatNumber } from "@/lib/format";
import { schoolService } from "@/services";
import { pendataanService } from "@/services/pendataanService";
import { useDataStore } from "@/stores/data-store";
import { usePendataanStore } from "@/stores/pendataan-store";
import type { School } from "@/types";
import { PENDATAAN_STATUS, type FormSummary, type PendataanStatus } from "@/types/pendataan";

interface Row { school: School; form: FormSummary | null; status: PendataanStatus; activity: string | null }
const REVIEW: PendataanStatus[] = ["Sudah Dikirim", "Menunggu Verifikasi"];

function PendataanContent() {
  const params = useSearchParams();
  const sRef = useDataStore((s) => s.schools);
  const schools = useAsync(() => schoolService.list(), [sRef]);
  const forms = useAsync(() => pendataanService.list(), []);
  const [tab, setTab] = useState("monitoring");
  const events = useAsync(() => (tab === "riwayat" ? pendataanService.events() : Promise.resolve(null)), [tab]);
  const [f, setF] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [sel, setSel] = useState<{ school: School | null; formId: string | null; tab: string } | null>(null);
  const [group, setGroup] = useState<EventGroup | "Semua">("Semua");

  const reload = () => { forms.reload(); events.reload(); void usePendataanStore.getState().refresh(); };

  const rows: Row[] = useMemo(() => {
    const byId = new Map((forms.data ?? []).map((x) => [x.schoolId, x]));
    return (schools.data ?? []).map((s) => {
      const form = byId.get(s.id) ?? null;
      return { school: s, form, status: form?.status ?? "Belum Dikirim", activity: form ? (form.submittedAt ?? form.lastSavedAt ?? form.openedAt ?? form.sentAt ?? form.createdAt) : null };
    });
  }, [schools.data, forms.data]);

  const filtered = useMemo(() => rows.filter((r) => (!f.kecamatan || r.school.kecamatan === f.kecamatan) && (!f.jenjang || r.school.jenjang === f.jenjang) && (!f.status || r.status === f.status) && (!search || `${r.school.nama} ${r.school.npsn}`.toLowerCase().includes(search.toLowerCase()))), [rows, f, search]);
  const counts = useMemo(() => Object.fromEntries(PENDATAAN_STATUS.map((s) => [s, rows.filter((r) => r.status === s).length])) as Record<PendataanStatus, number>, [rows]);
  const expired = rows.filter((r) => r.form?.expired && ["Menunggu Pengisian", "Sedang Diisi", "Perlu Perbaikan"].includes(r.status)).length;

  useEffect(() => {
    const id = params.get("form");
    if (!id || !forms.data) return;
    const form = forms.data.find((x) => x.id === id);
    if (form) setSel({ school: rows.find((r) => r.school.id === form.schoolId)?.school ?? null, formId: id, tab: "data" });
  }, [params, forms.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = useMemo<ColumnDef<Row, unknown>[]>(() => [
    { id: "nama", header: "Sekolah", accessorFn: (r) => r.school.nama, cell: ({ row }) => <div><p className="font-medium">{row.original.school.nama}</p><p className="text-xs text-muted-foreground">NPSN {row.original.school.npsn}</p></div> },
    { id: "jenjang", header: "Jenjang", accessorFn: (r) => r.school.jenjang },
    { id: "kecamatan", header: "Kecamatan", accessorFn: (r) => r.school.kecamatan },
    { id: "status", header: "Status", accessorFn: (r) => r.status, cell: ({ row }) => <StatusPendataanBadge status={row.original.status} expired={row.original.form?.expired} /> },
    { id: "progres", header: "Progres", accessorFn: (r) => r.form?.progress ?? 0, cell: ({ row }) => <Progress className="min-w-28" value={row.original.form?.progress ?? 0} label={`Progres ${row.original.school.nama}`} /> },
    { id: "batas", header: "Batas waktu", accessorFn: (r) => r.form?.expiresAt ?? "", cell: ({ row }) => (row.original.form ? formatDateTime(row.original.form.expiresAt) : "-") },
    { id: "aktivitas", header: "Aktivitas terakhir", accessorFn: (r) => r.activity ?? "", cell: ({ row }) => (row.original.activity ? formatDateTime(row.original.activity) : "-") },
    { id: "aksi", header: "Aksi", enableSorting: false, enableHiding: false, cell: ({ row }) => {
      const r = row.original;
      const review = REVIEW.includes(r.status);
      return !r.form
        ? <Button size="sm" onClick={() => setSel({ school: r.school, formId: null, tab: "link" })}><Send /> Buat & Kirim Formulir</Button>
        : <Button size="sm" variant={review ? "default" : "outline"} onClick={() => setSel({ school: r.school, formId: r.form!.id, tab: review ? "data" : "link" })}><Settings2 /> {review ? "Periksa Data" : "Kelola"}</Button>;
    } },
  ], []);

  const evs = (events.data ?? []).filter((e) => group === "Semua" || EVENT_META[e.type]?.group === group);
  const err = schools.error ?? forms.error;
  const progressAll = rows.length ? Math.round((counts["Disetujui"] / rows.length) * 100) : 0;

  return (
    <>
      <PageHeader title="Pendataan Sekolah" description="Kirim link formulir unik ke sekolah, pantau pengisian, lalu verifikasi data. Sekolah tidak memerlukan akun." breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Pendataan Sekolah" }]}
        actions={<Button variant="outline" size="sm" onClick={reload}><RefreshCw /> Muat ulang</Button>} />
      {err ? <ErrorState message={err} onRetry={reload} /> : (
        <div className="space-y-6">
          <section aria-label="Ringkasan status" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PENDATAAN_STATUS.map((s) => (
              <button key={s} type="button" onClick={() => setF((x) => ({ ...x, status: x.status === s ? "" : s }))} aria-pressed={f.status === s} className="rounded-lg text-left">
                <StatCard loading={schools.loading} label={s} value={formatNumber(counts[s])} hint={f.status === s ? "Filter aktif" : undefined} />
              </button>
            ))}
            <StatCard loading={schools.loading} label="Disetujui dari seluruh sekolah" value={`${progressAll}%`} hint={expired > 0 ? `${expired} formulir kedaluwarsa` : undefined} />
          </section>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList><TabsTrigger value="monitoring">Monitoring pengisian</TabsTrigger><TabsTrigger value="riwayat">Riwayat pengiriman & pengisian</TabsTrigger></TabsList>
            <TabsContent value="monitoring" className="space-y-4">
              <div className="rounded-lg border bg-card p-4"><FilterBar search={search} onSearch={setSearch} searchPlaceholder="Cari nama sekolah atau NPSN..." fields={[{ key: "kecamatan", label: "Kecamatan", options: KECAMATAN_LIST }, { key: "jenjang", label: "Jenjang", options: JENJANG_LIST }, { key: "status", label: "Status pendataan", options: PENDATAAN_STATUS }]} values={f} onChange={(k, v) => setF((x) => ({ ...x, [k]: v }))} onReset={() => { setF({}); setSearch(""); }} /></div>
              <DataTable columns={columns} data={filtered} loading={schools.loading || forms.loading} columnToggle={false} pageSize={15} />
            </TabsContent>
            <TabsContent value="riwayat" className="space-y-3">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter riwayat">
                {(["Semua", "Pengiriman", "Pengisian", "Verifikasi"] as const).map((g) => <Button key={g} size="sm" variant={group === g ? "default" : "outline"} onClick={() => setGroup(g)}>{g === "Pengiriman" ? "Pengiriman formulir" : g}</Button>)}
              </div>
              <EventList events={evs} showSchool />
            </TabsContent>
          </Tabs>
        </div>
      )}
      <FormManageDialog school={sel?.school ?? null} formId={sel?.formId ?? null} open={!!sel} initialTab={sel?.tab} onOpenChange={(o) => { if (!o) { setSel(null); reload(); } }} onChanged={reload} />
    </>
  );
}

export default function PendataanPage() {
  return <Suspense><PendataanContent /></Suspense>;
}
