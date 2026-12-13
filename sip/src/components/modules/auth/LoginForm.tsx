"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAuthStore } from "@/stores/auth-store";
import type { SessionUser } from "@/types";

const schema = z.object({
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});
type FormValues = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const ready = useHydrated();
  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const busy = useRef(false); // penjaga klik ganda: hanya satu proses login pada satu waktu
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  // Sudah punya sesi (mis. membuka /login saat masih masuk): langsung ke dashboard.
  useEffect(() => { if (ready && user && !busy.current) router.replace("/dashboard"); }, [ready, user, router]);

  const goDashboard = () => {
    router.replace("/dashboard");
    // Cadangan: bila perpindahan halaman macet (mis. jaringan lambat), lakukan navigasi penuh.
    setTimeout(() => { if (location.pathname === "/login") location.assign("/dashboard"); }, 4000);
  };

  const onSubmit = async (values: FormValues) => {
    if (busy.current) return;
    busy.current = true; setError(null); setRedirecting(true);
    try {
      const r = await api<{ user: SessionUser }>("/api/auth/login", { method: "POST", body: JSON.stringify(values) }, { admin: false, timeout: 20_000 });
      setSession(r.user);
      goDashboard(); // tombol tetap nonaktif sampai halaman berpindah
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal masuk.");
      busy.current = false; setRedirecting(false);
      toast.error("Login gagal");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {error && <p role="alert" className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="username" disabled={redirecting} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
        {errors.email && <p id="email-error" className="text-sm text-danger">{errors.email.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Kata sandi</Label>
        <div className="relative">
          <Input id="password" type={show ? "text" : "password"} autoComplete="current-password" className="pr-10" disabled={redirecting} aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} {...register("password")} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-neutral-600 hover:bg-muted">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password && <p id="password-error" className="text-sm text-danger">{errors.password.message}</p>}
      </div>
      <Button type="submit" className="w-full" disabled={redirecting} aria-busy={redirecting}>
        {redirecting ? <><Loader2 className="animate-spin" /> Memproses...</> : "Masuk"}
      </Button>
    </form>
  );
}
