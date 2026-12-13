import type { SchoolPayload } from "@/lib/schemas";
import { getState, mutate } from "./_core";

export interface SchoolFilter { search?: string; kecamatan?: string; jenjang?: string; status?: string }

export const schoolService = {
  list: async (filter: SchoolFilter = {}) => {
    const q = filter.search?.trim().toLowerCase();
    return getState().schools.filter((s) =>
      (!q || s.nama.toLowerCase().includes(q) || (s.npsn ?? "").includes(q)) && (!filter.kecamatan || s.kecamatan === filter.kecamatan) &&
      (!filter.jenjang || s.jenjang === filter.jenjang) && (!filter.status || s.status === filter.status));
  },
  getById: async (id: string) => getState().schools.find((s) => s.id === id) ?? null,
  create: (p: SchoolPayload) => mutate("POST", "/api/data/schools", p, { title: "Sekolah ditambahkan", description: p.nama }),
  update: (id: string, p: SchoolPayload) => mutate("PUT", `/api/data/schools/${id}`, p, { title: "Data sekolah diperbarui", description: p.nama }),
  remove: (id: string) => mutate("DELETE", `/api/data/schools/${id}`, undefined, { title: "Sekolah dihapus" }),
};
