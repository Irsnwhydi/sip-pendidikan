import type { Jenjang } from "@/types";

export const JENJANG_MARKER: Record<Jenjang, { color: string; letter: string }> = {
  "PAUD/TK": { color: "#A16207", letter: "P" },
  "SD/MI": { color: "#0A6BAD", letter: "S" },
  "SMP/MTs": { color: "#3A7A1C", letter: "M" },
  PKBM: { color: "#1E3A5F", letter: "K" },
};
