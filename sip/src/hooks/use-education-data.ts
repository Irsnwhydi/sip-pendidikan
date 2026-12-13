"use client";

import { useMemo } from "react";
import { useAsync } from "@/hooks/use-async";
import { buildMetrics, type SchoolMetric } from "@/lib/analytics";
import { schoolService, settingsService, yearDataService } from "@/services";
import { useDataStore } from "@/stores/data-store";
import type { AppSettings, School, YearData } from "@/types";

export interface EducationData {
  schools: School[];
  yearData: YearData[];
  years: string[];
  settings: AppSettings;
}

/** Memuat sekolah, data tahunan, dan pengaturan lewat service layer; reload otomatis saat data di database berubah. */
export function useEducationData() {
  const schoolsRef = useDataStore((s) => s.schools);
  const yearRef = useDataStore((s) => s.yearData);
  const settingsRef = useDataStore((s) => s.settings);
  return useAsync<EducationData>(async () => {
    const [schools, yearData, years, settings] = await Promise.all([schoolService.list(), yearDataService.list(), yearDataService.years(), settingsService.get()]);
    return { schools, yearData, years, settings };
  }, [schoolsRef, yearRef, settingsRef]);
}

export function useMetrics(data: EducationData | null, tahunAjaran: string): SchoolMetric[] {
  return useMemo(() => (data ? buildMetrics(data.schools, data.yearData, tahunAjaran, tahunAjaran === data.settings.tahunAjaranAktif) : []), [data, tahunAjaran]);
}

export function useActiveYear(): string {
  return useDataStore((s) => s.settings.tahunAjaranAktif);
}

export function useYears(): string[] {
  return useDataStore((s) => s.tahunAjaran);
}
