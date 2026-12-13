import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4"><div className="flex w-full max-w-md flex-col items-center gap-5 rounded-lg border border-white/70 bg-white/95 px-6 py-10 text-center shadow-lg">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary"><Compass className="h-8 w-8" aria-hidden="true" /></span>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-primary">Kesalahan 404</p>
        <h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mx-auto max-w-md text-muted-foreground">Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan.</p>
      </div>
      <Button asChild><Link href="/dashboard">Kembali ke Dashboard</Link></Button>
    </div></main>
  );
}
