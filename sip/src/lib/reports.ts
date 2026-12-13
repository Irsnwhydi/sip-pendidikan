import { generateInsight, groupMetrics, totals, trendByYear, type SchoolMetric } from "@/lib/analytics";
import { JENJANG_LIST } from "@/lib/constants";
import { formatDecimal, formatPercent } from "@/lib/format";
import type { AppSettings, School, YearData } from "@/types";

export const REPORT_TYPES = [
  ["sekolah", "Data Sekolah"], ["siswa", "Peserta Didik"], ["guru", "Tenaga Pendidik"], ["rekap", "Rekapitulasi Pendidikan"], ["analisis", "Analisis dan Statistik"],
  ["sebaran", "Persebaran Sekolah"],
] as const;
export type ReportType = (typeof REPORT_TYPES)[number][0];

export interface ReportData {
  headers: string[];
  rows: (string | number)[][];
  total?: (string | number)[];
  numericFrom: number;
}

export interface ReportContext {
  metrics: SchoolMetric[];
  schools: School[];
  yearData: YearData[];
  years: string[];
  settings: AppSettings;
  tahunAjaran: string;
  kecamatan: string;
  jenjang: string;
}

const n = (v: number) => v;

/** Seluruh laporan dihitung dari dataset yang sama dengan modul lain agar angka konsisten. */
export function buildReport(type: ReportType, c: ReportContext): ReportData {
  const rows = c.metrics.filter((m) => (!c.kecamatan || m.school.kecamatan === c.kecamatan) && (!c.jenjang || m.school.jenjang === c.jenjang));
  const t = totals(rows);
  const rasio = (s: number, g: number) => (g ? `1:${formatDecimal(s / g)}` : "-");

  switch (type) {
    case "sekolah":
      return { headers: ["No", "NPSN", "Nama", "Jenjang", "Status", "Kecamatan", "Peserta Didik", "Guru", "Akreditasi"], numericFrom: 6,
        rows: rows.map((m, i) => [i + 1, m.school.npsn ?? "-", m.school.nama, m.school.jenjang, m.school.status, m.school.kecamatan, n(m.siswa), n(m.guru), m.school.akreditasi]),
        total: ["", "", `Total ${rows.length} sekolah`, "", "", "", t.siswa, t.guru, ""] };
    case "siswa":
      return { headers: ["No", "Sekolah", "Jenjang", "Kecamatan", "Laki-laki", "Perempuan", "Jumlah"], numericFrom: 4,
        rows: rows.map((m, i) => [i + 1, m.school.nama, m.school.jenjang, m.school.kecamatan, n(m.laki), n(m.perempuan), n(m.siswa)]), total: ["", "Total", "", "", t.laki, t.perempuan, t.siswa] };
    case "guru":
      return { headers: ["No", "Sekolah", "Jenjang", "Guru", "ASN", "Non-ASN", "Tendik", "Rasio"], numericFrom: 3,
        rows: rows.map((m, i) => [i + 1, m.school.nama, m.school.jenjang, n(m.guru), m.splitKnown ? n(m.guruASN) : "-", m.splitKnown ? n(m.guruNonASN) : "-", n(m.tendik), rasio(m.siswa, m.guru)]),
        total: ["", `Total (ASN/non-ASN dari ${t.splitSekolah} sekolah)`, "", t.guru, t.guruASN, t.guruNonASN, t.tendik, rasio(t.siswa, t.guru)] };
    case "rekap": {
      const g = groupMetrics(rows, (m) => m.school.kecamatan);
      return { headers: ["Kecamatan", "Sekolah", "Negeri", "Swasta", "Peserta Didik", "Guru", "Tendik", "Rasio"], numericFrom: 1,
        rows: g.map((x) => [x.key, x.total.sekolah, x.total.negeri, x.total.swasta, x.total.siswa, x.total.guru, x.total.tendik, rasio(x.total.siswa, x.total.guru)]),
        total: ["Total", t.sekolah, t.negeri, t.swasta, t.siswa, t.guru, t.tendik, rasio(t.siswa, t.guru)] };
    }
    case "analisis": {
      const trend = trendByYear(c.schools, c.yearData, c.years, c.settings.tahunAjaranAktif);
      const kinds = [["sebaran", "Persebaran sekolah"], ["siswa", "Peserta didik"], ["guru", "Tenaga pendidik"], ["rasio", "Rasio guru-siswa"], ["kecamatan", "Antar kecamatan"], ["tren", "Perkembangan"], ["negeriSwasta", "Negeri vs swasta"], ["fasilitas", "Kebutuhan fasilitas"]] as const;
      return { headers: ["Analisis", "Interpretasi (dihasilkan dari data)"], numericFrom: 99,
        rows: kinds.map(([k, l]) => [l, generateInsight(k, { rows, settings: c.settings, trend }).join(" ")]) };
    }
    case "sebaran": {
      const g = groupMetrics(rows, (m) => m.school.kecamatan);
      return { headers: ["Kecamatan", ...JENJANG_LIST, "Total", "Persentase"], numericFrom: 1,
        rows: g.map((x) => [x.key, ...JENJANG_LIST.map((j) => x.rows.filter((m) => m.school.jenjang === j).length), x.total.sekolah, formatPercent((x.total.sekolah / (t.sekolah || 1)) * 100)]),
        total: ["Total", ...JENJANG_LIST.map((j) => rows.filter((m) => m.school.jenjang === j).length), t.sekolah, formatPercent(100)] };
    }
  }
}
