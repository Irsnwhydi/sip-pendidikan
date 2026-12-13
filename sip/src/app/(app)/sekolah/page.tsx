"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SchoolForm } from "@/components/modules/sekolah/SchoolForm";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { ExportMenu } from "@/components/shared/ExportMenu";
import { FilterBar } from "@/components/shared/FilterBar";
import { ReportTable } from "@/components/shared/ReportTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAsync } from "@/hooks/use-async";
import { JENJANG_LIST, KECAMATAN_LIST, STATUS_SEKOLAH_LIST } from "@/lib/constants";
import type { ExportColumn } from "@/lib/export";
import { formatNumber } from "@/lib/format";
import { schoolService } from "@/services";
import { useDataStore } from "@/stores/data-store";
import type { School } from "@/types";

const exportColumns: ExportColumn<School>[] = [
  { header: "NPSN", value: (s) => s.npsn ?? "" }, { header: "Nama", value: (s) => s.nama }, { header: "Jenjang", value: (s) => s.jenjang },
  { header: "Status", value: (s) => s.status }, { header: "Alamat", value: (s) => s.alamat }, { header: "Kecamatan", value: (s) => s.kecamatan },
  { header: "Kelurahan", value: (s) => s.kelurahan ?? "" }, { header: "Kode Pos", value: (s) => s.kodePos ?? "" }, { header: "Lat", value: (s) => s.lat ?? "" },
  { header: "Lng", value: (s) => s.lng ?? "" }, { header: "Rombel", value: (s) => s.jumlahRombel }, { header: "Peserta Didik", value: (s) => s.jumlahSiswa },
  { header: "Guru", value: (s) => s.jumlahGuru }, { header: "Tendik", value: (s) => s.jumlahTendik }, { header: "Tahun Berdiri", value: (s) => s.tahunBerdiri ?? "" },
  { header: "Akreditasi", value: (s) => s.akreditasi },
];

export default function SekolahPage() {
  const ref = useDataStore((s) => s.schools);
  const { data, loading, error, reload } = useAsync(() => schoolService.list(), [ref]);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<School | null>(null);
  const [deleting, setDeleting] = useState<School | null>(null);

  const kelurahanList = useMemo(() => [...new Set((data ?? []).filter((s) => !filters.kecamatan || s.kecamatan === filters.kecamatan).map((s) => s.kelurahan).filter((k): k is string => !!k))].sort(), [data, filters.kecamatan]);
  const filtered = useMemo(() => (data ?? []).filter((s) =>
    (!filters.kecamatan || s.kecamatan === filters.kecamatan) && (!filters.kelurahan || s.kelurahan === filters.kelurahan) &&
    (!filters.jenjang || s.jenjang === filters.jenjang) && (!filters.status || s.status === filters.status) &&
    (!search || `${s.nama} ${s.npsn ?? ""}`.toLowerCase().includes(search.toLowerCase())),
  ), [data, filters, search]);

  const columns = useMemo<ColumnDef<School, unknown>[]>(() => [
    { id: "npsn", header: "NPSN", accessorFn: (s) => s.npsn ?? "", cell: ({ row }) => row.original.npsn ?? <span className="text-muted-foreground">Belum ada</span> },
    { accessorKey: "nama", header: "Nama", cell: ({ row }) => <Link href={`/sekolah/${row.original.id}`} className="font-medium text-primary hover:underline">{row.original.nama}</Link> },
    { accessorKey: "jenjang", header: "Jenjang" },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge variant={row.original.status === "Negeri" ? "default" : "neutral"}>{row.original.status}</Badge> },
    { accessorKey: "kecamatan", header: "Kecamatan" },
    { id: "kelurahan", header: "Kelurahan", accessorFn: (s) => s.kelurahan ?? "", cell: ({ row }) => row.original.kelurahan ?? "-" },
    { accessorKey: "jumlahSiswa", header: "Peserta Didik", cell: ({ row }) => <span className="tabular-nums">{formatNumber(row.original.jumlahSiswa)}</span> },
    { accessorKey: "jumlahGuru", header: "Guru", cell: ({ row }) => <span className="tabular-nums">{formatNumber(row.original.jumlahGuru)}</span> },
    { accessorKey: "akreditasi", header: "Akreditasi" },
    { id: "aksi", header: "Aksi", enableSorting: false, enableHiding: false, cell: ({ row }) => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" aria-label={`Ubah ${row.original.nama}`} onClick={() => { setEditing(row.original); setFormOpen(true); }}><Pencil /></Button>
        <Button variant="ghost" size="icon" aria-label={`Hapus ${row.original.nama}`} onClick={() => setDeleting(row.original)}><Trash2 className="text-danger" /></Button>
      </div>
    ) },
  ], []);

  return (
    <>
      <PageHeader
        title="Data Sekolah" description="Pengelolaan data satuan pendidikan."
        breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Data Sekolah" }]}
        actions={<>
          
          <ExportMenu rows={filtered} columns={exportColumns} fileName="data-sekolah" title="Data Sekolah Kota Pontianak" landscape />
          <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> Tambah Sekolah</Button>
        </>}
      />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-4">
          <div className="no-print rounded-lg border bg-card p-4">
            <FilterBar
              search={search} onSearch={setSearch} searchPlaceholder="Cari nama sekolah atau NPSN..."
              fields={[
                { key: "kecamatan", label: "Kecamatan", options: KECAMATAN_LIST },
                { key: "kelurahan", label: "Kelurahan", options: kelurahanList },
                { key: "jenjang", label: "Jenjang", options: JENJANG_LIST },
                { key: "status", label: "Status", options: STATUS_SEKOLAH_LIST },
              ]}
              values={filters}
              onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v, ...(k === "kecamatan" ? { kelurahan: "" } : {}) }))}
              onReset={() => { setFilters({}); setSearch(""); }}
            />
          </div>
          <div className="print:hidden"><DataTable columns={columns} data={filtered} loading={loading} /></div>
          <div className="hidden print:block">
            <h2 className="mb-2 text-lg font-bold">Data Sekolah Kota Pontianak</h2>
            <ReportTable rows={filtered} columns={exportColumns.slice(0, 8).map((c) => ({ ...c, value: (r: School) => String(c.value(r)) }))} />
          </div>
        </div>
      )}
      <SchoolForm open={formOpen} onOpenChange={setFormOpen} school={editing} />
      <ConfirmDialog
        open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}
        description={`Data "${deleting?.nama ?? ""}" akan dihapus dari sesi demo ini.`}
        onConfirm={async () => { if (deleting) await schoolService.remove(deleting.id); }}
      />
    </>
  );
}
