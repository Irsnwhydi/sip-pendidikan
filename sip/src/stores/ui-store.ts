"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { STORAGE_KEYS } from "@/lib/constants";

interface UiState {
  sidebarCollapsed: boolean;
  mobileOpen: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  toggleSidebar: () => void;
  setMobileOpen: (v: boolean) => void;
}

/** Preferensi tampilan (sidebar) tersimpan di localStorage; bukan data aplikasi. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileOpen: false,
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileOpen: (v) => set({ mobileOpen: v }),
    }),
    { name: STORAGE_KEYS.ui, storage: createJSONStorage(() => localStorage), skipHydration: true, partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }) },
  ),
);
