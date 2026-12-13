import type { AppSettings } from "@/types";
import { getState, mutate } from "./_core";

export const settingsService = {
  get: async () => getState().settings,
  update: (next: AppSettings) => mutate("PUT", "/api/data/settings", next, { title: "Pengaturan disimpan" }),
};
