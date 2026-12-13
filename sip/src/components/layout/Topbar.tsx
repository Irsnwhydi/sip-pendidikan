"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, LogOut, Menu, Search, Settings, User } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useAsync } from "@/hooks/use-async";
import { navGroups } from "@/config/nav";
import { schoolService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";
import { clearDataCache } from "@/services/_core";
import { useDataStore } from "@/stores/data-store";
import { useUiStore } from "@/stores/ui-store";

function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const { data: schools } = useAsync(() => (debounced.length >= 2 ? schoolService.list({ search: debounced }) : Promise.resolve([])), [debounced]);
  const modules = debounced.length >= 2
    ? navGroups.flatMap((g) => g.items.flatMap((i) => (i.children ? i.children : [i]))).filter((i) => i.title.toLowerCase().includes(debounced.toLowerCase())).slice(0, 4)
    : [];
  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };
  const show = open && debounced.length >= 2;

  return (
    <div className="relative w-full max-w-md" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <label htmlFor="global-search" className="sr-only">Pencarian global</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-600" aria-hidden="true" />
      <Input id="global-search" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="Cari modul atau sekolah..." className="pl-9" autoComplete="off" />
      {show && (
        <div className="absolute left-0 right-0 top-12 z-40 max-h-80 overflow-y-auto rounded-md border bg-card p-1 shadow-md">
          {modules.length === 0 && (schools?.length ?? 0) === 0 && <p className="px-3 py-3 text-sm text-muted-foreground">Tidak ada hasil.</p>}
          {modules.map((m) => <button key={m.href} type="button" onClick={() => go(m.href)} className="flex w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-muted">Modul: {m.title}</button>)}
          {schools?.slice(0, 6).map((s) => (
            <button key={s.id} type="button" onClick={() => go(`/sekolah/${s.id}`)} className="flex w-full flex-col rounded-sm px-3 py-2 text-left text-sm hover:bg-muted">
              <span className="font-medium">{s.nama}</span>
              <span className="text-xs text-muted-foreground">{s.jenjang} · {s.kecamatan}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const initials = "AS";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex items-center gap-2 rounded-md p-1 hover:bg-muted" aria-label="Menu akun">
          <Avatar><AvatarFallback>{initials}</AvatarFallback></Avatar>
          <span className="hidden text-left leading-tight md:block">
            <span className="block max-w-40 truncate text-sm font-medium">{user?.email}</span>
            <span className="block text-xs text-muted-foreground">Admin SIP</span>
          </span>
          <ChevronDown className="hidden h-4 w-4 md:block" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/pengaturan")}><User /> Profil</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/pengaturan")}><Settings /> Pengaturan</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => { void fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined); logout(); clearDataCache(); useDataStore.getState().reset(); toast.success("Anda telah keluar"); router.replace("/login"); }}><LogOut /> Keluar</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Topbar() {
  const setMobileOpen = useUiStore((s) => s.setMobileOpen);
  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-white/70 bg-white/90 px-4 shadow-card sm:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu" onClick={() => setMobileOpen(true)}><Menu className="h-5 w-5" /></Button>
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-1">
        <AccountMenu />
      </div>
    </header>
  );
}
