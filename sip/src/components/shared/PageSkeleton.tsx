"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Pesan loading yang makin jelas bila koneksi lambat (tidak hanya kotak kosong). */
export function LoadingPill({ label = "Memuat data" }: { label?: string }) {
  const [sec, setSec] = useState(0);
  useEffect(() => { const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  const msg = sec < 6 ? `${label}...` : sec < 15 ? "Koneksi sedang lambat, mohon tunggu..." : "Masih mencoba menghubungi server...";
  return (
    <div className="flex justify-center">
      <p className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/95 px-4 py-2 text-sm font-medium text-primary shadow-card" aria-live="polite">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{msg}
        {sec >= 6 && <span className="text-xs font-normal text-muted-foreground">({sec} dtk)</span>}
      </p>
    </div>
  );
}

const bar = "bg-neutral-200";

/** Kerangka halaman: kartu putih bergaya sama dengan isi sebenarnya, sehingga perpindahan terasa mulus. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Memuat halaman" className="space-y-6">
      <LoadingPill />
      <Card className="space-y-3 border-white/70 bg-white/90 p-5">
        <Skeleton className={`h-4 w-40 ${bar}`} /><Skeleton className={`h-8 w-64 ${bar}`} /><Skeleton className={`h-4 w-80 max-w-full ${bar}`} />
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="space-y-3 p-5"><Skeleton className={`h-4 w-28 ${bar}`} /><Skeleton className={`h-8 w-24 ${bar}`} /><Skeleton className={`h-3 w-20 ${bar}`} /></Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i} className="space-y-4 p-5"><Skeleton className={`h-5 w-48 ${bar}`} /><Skeleton className={`h-48 w-full ${bar}`} /></Card>
        ))}
      </div>
      <span className="sr-only">Memuat...</span>
    </div>
  );
}
