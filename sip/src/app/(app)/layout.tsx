"use client";

import { AppShell } from "@/components/layout/AppShell";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { useAppData } from "@/hooks/use-hydrated";
import { useDataStore } from "@/stores/data-store";

/**
 * Kerangka aplikasi (sidebar, topbar) tampil seketika; hanya isi halaman yang menunggu data.
 * Salinan data terakhir di perangkat dipakai dulu agar buka ulang terasa instan, lalu disegarkan dari database.
 * Sesi tidak sah dijawab 401 oleh server dan klien diarahkan ke /login.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const loaded = useDataStore((s) => s.loaded);
  const { error, retry } = useAppData();
  return (
    <AppShell>
      {loaded ? children : error ? <div className="mx-auto max-w-xl"><ErrorState message={error} onRetry={retry} /></div> : <PageSkeleton />}
    </AppShell>
  );
}
