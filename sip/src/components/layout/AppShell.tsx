"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { Footer } from "./Footer";
import { PageTransition } from "./PageTransition";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const pathname = usePathname();
  return (
    <div className="min-h-screen">
      <a href="#konten-utama" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Lewati ke konten utama</a>
      <Sidebar />
      <div className={cn("flex min-h-screen flex-col print:pl-0 transition-[padding] duration-200", collapsed ? "lg:pl-[var(--sidebar-width-collapsed)]" : "lg:pl-[var(--sidebar-width)]")}>
        <Topbar />
        <main id="konten-utama" key={pathname} tabIndex={-1} className="flex-1 px-4 py-6 outline-none sm:px-6"><PageTransition>{children}</PageTransition></main>
        <Footer />
      </div>
    </div>
  );
}
