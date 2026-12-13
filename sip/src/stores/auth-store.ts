"use client";

import { create } from "zustand";
import type { SessionUser } from "@/types";

interface AuthState {
  user: SessionUser | null;
  /** true setelah status sesi dari server diketahui. */
  checked: boolean;
  setSession: (user: SessionUser | null) => void;
  logout: () => void;
}

/** Status sesi berasal dari cookie httpOnly yang diterbitkan server (bukan dari penyimpanan browser). */
export const useAuthStore = create<AuthState>()((set) => ({
  user: null, checked: false,
  setSession: (user) => set({ user, checked: true }),
  logout: () => set({ user: null, checked: true }),
}));
