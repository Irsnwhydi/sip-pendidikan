"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SchoolMap } from "@/components/map";
import { JENJANG_MARKER } from "@/components/map/constants";
import { ErrorState } from "@/components/shared/ErrorState";
import { FilterBar } from "@/components/shared/FilterBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAsync } from "@/hooks/use-async";
import { JENJANG_LIST, KECAMATAN_LIST, STATUS_SEKOLAH_LIST } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { schoolService } from "@/services";
import { useDataStore } from "@/stores/data-store";
import type { School } from "@/types";

export default function PetaPage() {
  const ref = useDataStore((s) => s.schools);
  const { data, loading, error, reload } = useAsync(() => schoolService.list(), [ref]);
  const [f, setF] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<School | null>(null);
  const filtered = useMemo(() => (data ?? []).filter((s) => (!f.jenjang || s.jenjang === f.jenjang) && (!f.status || s.status === f.status) && (!f.kecamatan || s.kecamatan === f.kecamatan)), [data, f]);

  return (
    <>
      <PageHeader title="Peta Persebaran Sekolah" description="Sebaran satuan pendidikan di Kota Pontianak." breadcrumb={[{ label: "Beranda", href: "/dashboard" }, { label: "Peta" }]} />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-4">
          <div className="rounded-lg border bg-card p-4">
            <FilterBar fields={[{ key: "jenjang", label: "Jenjang", options: JENJANG_LIST }, { key: "status", label: "Status", options: STATUS_SEKOLAH_LIST }, { key: "kecamatan", label: "Kecamatan", options: KECAMATAN_LIST }]} values={f} onChange={(k, v) => setF((s) => ({ ...s, [k]: v }))} onReset={() => { setF({}); setSelected(null); }} />
          </div>
          {!loading && filtered.some((s) => s.lat === null) && <p className="rounded-md bg-info-soft px-3 py-2 text-sm text-neutral-800">{formatNumber(filtered.filter((s) => s.lat === null).length)} dari {formatNumber(filtered.length)} sekolah belum memiliki koordinat. Koordinat diisi sekolah melalui formulir Pendataan Sekolah atau oleh admin di Data Sekolah.</p>}
          <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
            <div className="space-y-2">
              {loading ? <div className="h-[560px] animate-pulse rounded-lg bg-neutral-200" /> : <SchoolMap schools={filtered} selectedId={selected?.id} onSelect={setSelected} height={560} />}
              <ul className="flex flex-wrap items-center gap-4 rounded-lg border border-white/70 bg-white/90 px-4 py-2 text-sm shadow-card" aria-label="Legenda">
                {JENJANG_LIST.map((j) => (
                  <li key={j} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: JENJANG_MARKER[j].color }}>{JENJANG_MARKER[j].letter}</span>{j}
                  </li>
                ))}
                <li className="text-muted-foreground">Menampilkan {formatNumber(filtered.filter((s) => s.lat !== null).length)} sekolah berkoordinat</li>
              </ul>
            </div>
            <Card className="h-fit">
              <CardHeader><CardTitle>Detail sekolah</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {!selected ? (
                  <p className="flex items-start gap-2 text-muted-foreground"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />Klik penanda pada peta untuk melihat detail sekolah.</p>
                ) : (
                  <>
                    <p className="font-semibold">{selected.nama}</p>
                    <div className="flex flex-wrap gap-1"><Badge>{selected.jenjang}</Badge><Badge variant="neutral">{selected.status}</Badge></div>
                    <dl className="grid grid-cols-[7rem_1fr] gap-y-1">
                      <dt className="text-muted-foreground">NPSN</dt><dd>{selected.npsn ?? "Belum ada"}</dd>
                      <dt className="text-muted-foreground">Alamat</dt><dd>{selected.alamat}</dd>
                      <dt className="text-muted-foreground">Kecamatan</dt><dd>{selected.kecamatan}</dd>
                      <dt className="text-muted-foreground">Peserta didik</dt><dd>{formatNumber(selected.jumlahSiswa)}</dd>
                      <dt className="text-muted-foreground">Guru</dt><dd>{formatNumber(selected.jumlahGuru)}</dd>
                      <dt className="text-muted-foreground">Akreditasi</dt><dd>{selected.akreditasi}</dd>
                    </dl>
                    <Button asChild size="sm" className="w-full"><Link href={`/sekolah/${selected.id}`}>Lihat halaman detail</Link></Button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
