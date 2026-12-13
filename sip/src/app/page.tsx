"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandedLoader } from "@/components/shared/BrandedLoader";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAuthStore } from "@/stores/auth-store";

/** Root: arahkan ke /dashboard bila sudah login, selain itu ke /login. */
export default function RootPage() {
  const router = useRouter();
  const ready = useHydrated();
  const user = useAuthStore((s) => s.user);
  useEffect(() => { if (ready) router.replace(user ? "/dashboard" : "/login"); }, [ready, user, router]);
  return <BrandedLoader />;
}
