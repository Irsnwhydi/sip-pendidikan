"use client";

import { create } from "zustand";
import { api } from "@/lib/api";

interface PendataanState {
  counts: Record<string, number>;
  loaded: boolean;
  refresh: () => Promise<void>;
}

let inflight: Promise<void> | null = null;

/** Ringkasan jumlah formulir per status (ringan). Dipakai badge menu dan kartu dashboard. */
export const usePendataanStore = create<PendataanState>()((set) => ({
  counts: {}, loaded: false,
  refresh: () => {
    inflight ??= api<{ counts: Record<string, number> }>("/api/pendataan/summary")
      .then((r) => set({ counts: r.counts, loaded: true }), () => undefined)
      .finally(() => { inflight = null; });
    return inflight;
  },
}));

export const perluDiperiksa = (c: Record<string, number>): number => (c["Sudah Dikirim"] ?? 0) + (c["Menunggu Verifikasi"] ?? 0);
