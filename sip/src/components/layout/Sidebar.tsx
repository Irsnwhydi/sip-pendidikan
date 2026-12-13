"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { navGroups } from "@/config/nav";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { perluDiperiksa, usePendataanStore } from "@/stores/pendataan-store";
import { useUiStore } from "@/stores/ui-store";
import type { NavItem } from "@/types";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Logo } from "./Logo";
import { navIcons } from "./nav-icons";

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function NavLink({ item, collapsed, depth = 0, onNavigate }: { item: NavItem; collapsed: boolean; depth?: number; onNavigate?: () => void }) {
  const pathname = usePathname();
  const Icon = navIcons[item.icon];
  const childActive = item.children?.some((c) => isActive(pathname, c.href)) ?? false;
  const active = item.children ? childActive : isActive(pathname, item.href);
  const [open, setOpen] = useState(childActive);
  const badge = usePendataanStore((s) => (item.href === "/pendataan" ? perluDiperiksa(s.counts) : 0));

  const base = cn(
    "group flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
    active ? "bg-white/15 text-white" : "text-sidebar-foreground hover:bg-white/10 hover:text-white",
    collapsed && "justify-center px-0",
    depth > 0 && "py-1.5 font-normal",
  );

  const inner = (
    <>
      {Icon && depth === 0 && <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />}
      {!collapsed && <span className="flex-1 truncate text-left">{item.title}</span>}
      {badge > 0 && <span aria-label={`${badge} menunggu pemeriksaan`} className={cn("flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-semibold text-danger-foreground", collapsed && "absolute right-1 top-0 h-4 min-w-4 text-[10px]")}>{badge}</span>}
      {!collapsed && item.children && <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />}
    </>
  );

  const control = item.children ? (
    <button type="button" className={base} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={collapsed ? item.title : undefined}>
      {inner}
    </button>
  ) : (
    <Link href={item.href} className={base} aria-current={active ? "page" : undefined} aria-label={collapsed ? item.title : undefined} onClick={onNavigate}>
      {inner}
    </Link>
  );

  return (
    <li className="relative">
      {active && !collapsed && depth === 0 && <span aria-hidden="true" className="absolute inset-y-1 -left-3 w-1 rounded-r bg-accent" />}
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{control}</TooltipTrigger>
          <TooltipContent side="right">{item.title}</TooltipContent>
        </Tooltip>
      ) : control}
      {item.children && open && !collapsed && (
        <ul className="ml-5 mt-1 space-y-1 border-l border-white/15 pl-3">
          {item.children.map((c) => <NavLink key={c.href} item={c} collapsed={false} depth={depth + 1} onNavigate={onNavigate} />)}
        </ul>
      )}
    </li>
  );
}

function SidebarBody({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <TooltipProvider delayDuration={100}>
      <div className={cn("flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4", collapsed && "justify-center px-0")}>
        <Logo size={36} />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold text-white">{siteConfig.shortName}</p>
            <p className="truncate text-xs text-sidebar-muted">{siteConfig.agencyShort}</p>
          </div>
        )}
      </div>
      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5">
            {!collapsed && <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-sidebar-muted">{group.label}</p>}
            <ul className="space-y-1">
              {group.items.map((item) => <NavLink key={item.href + item.title} item={item} collapsed={collapsed} onNavigate={onNavigate} />)}
            </ul>
          </div>
        ))}
      </nav>
    </TooltipProvider>
  );
}

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);
  const mobileOpen = useUiStore((s) => s.mobileOpen);
  const setMobileOpen = useUiStore((s) => s.setMobileOpen);

  return (
    <>
      <aside
        className={cn("no-print fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-white/10 bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex", collapsed ? "w-[var(--sidebar-width-collapsed)]" : "w-[var(--sidebar-width)]")}
      >
        <SidebarBody collapsed={collapsed} />
        <div className="border-t border-white/10 p-3">
          <button
            type="button" onClick={toggle}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-white/10 hover:text-white", collapsed && "justify-center px-0")}
          >
            {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
            {!collapsed && <span>Ciutkan</span>}
          </button>
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="border-white/10 bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
          <SheetDescription className="sr-only">Daftar modul aplikasi</SheetDescription>
          <SidebarBody collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
