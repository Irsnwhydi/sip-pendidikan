"use client";

import { create } from "zustand";
import { DEFAULT_SETTINGS } from "@/lib/default-settings";
import type { Bootstrap } from "@/types";

export type DataPayload = Omit<Bootstrap, "user">;

interface DataState extends DataPayload {
  loaded: boolean;
  setAll: (b: DataPayload) => void;
  reset: () => void;
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const KEYS = ["schools", "yearData", "settings", "tahunAjaran"] as const;

/** Salinan data dari database (sumber kebenaran ada di server). Hanya koleksi yang berubah yang diganti agar halaman tidak dirender ulang tanpa perlu. */
export const useDataStore = create<DataState>()((set, get) => ({
  schools: [], yearData: [], settings: DEFAULT_SETTINGS, tahunAjaran: [], loaded: false,
  reset: () => set({ schools: [], yearData: [], settings: DEFAULT_SETTINGS, tahunAjaran: [], loaded: false }),
  setAll: (b) => {
    const cur = get();
    const next: Partial<DataState> = {};
    for (const k of KEYS) if (!cur.loaded || !same(cur[k], b[k])) (next as Record<string, unknown>)[k] = b[k];
    if (!cur.loaded) next.loaded = true;
    if (Object.keys(next).length > 0) set(next);
  },
}));
