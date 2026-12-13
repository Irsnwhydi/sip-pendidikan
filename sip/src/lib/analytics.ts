import { formatDecimal, formatNumber, formatPercent } from "@/lib/format";
import type { AppSettings, Jenjang, School, YearData } from "@/types";

export interface SchoolMetric {
  school: School;
  siswa: number;
  laki: number;
  perempuan: number;
  rombel: number;
  guru: number;
  /** 0 bila sekolah belum mendata pemisahan ASN/non-ASN (lihat splitKnown). */
  guruASN: number;
  guruNonASN: number;
  splitKnown: boolean;
  tendik: number;
  sertifikasi: number;
  year: YearData | undefined;
}

/**
 * Menggabungkan sekolah dengan data tahun ajaran terpilih (school_year_data).
 * Tahun ajaran aktif menyertakan semua sekolah (sekolah baru tanpa data tercatat 0); tahun lain hanya sekolah yang punya data.
 */
export function buildMetrics(schools: readonly School[], yearData: readonly YearData[], tahunAjaran: string, includeAll = false): SchoolMetric[] {
  const byId = new Map(yearData.filter((y) => y.tahunAjaran === tahunAjaran).map((y) => [y.sekolahId, y]));
  return schools.filter((s) => includeAll || byId.has(s.id)).map((school) => {
    const y = byId.get(school.id);
    const laki = y ? y.perKelas.reduce((a, k) => a + k.laki, 0) : 0;
    const perempuan = y ? y.perKelas.reduce((a, k) => a + k.perempuan, 0) : 0;
    const known = y?.guruASN != null && y?.guruNonASN != null;
    return {
      school, siswa: laki + perempuan, laki, perempuan, rombel: y?.jumlahRombel ?? 0, guru: y?.guru ?? 0,
      guruASN: known ? y!.guruASN! : 0, guruNonASN: known ? y!.guruNonASN! : 0, splitKnown: !!known,
      tendik: y?.tendik ?? 0, sertifikasi: y?.sertifikasi ?? 0, year: y,
    };
  });
}

export interface Totals {
  sekolah: number; negeri: number; swasta: number; siswa: number; laki: number; perempuan: number; guru: number;
  guruASN: number; guruNonASN: number; /** jumlah sekolah yang sudah mendata pemisahan ASN/non-ASN */ splitSekolah: number;
  tendik: number; sertifikasi: number; rombel: number; baru: number; mutasi: number; lulus: number; putus: number;
}

export function totals(rows: readonly SchoolMetric[]): Totals {
  const t: Totals = { sekolah: rows.length, negeri: 0, swasta: 0, siswa: 0, laki: 0, perempuan: 0, guru: 0, guruASN: 0, guruNonASN: 0, splitSekolah: 0, tendik: 0, sertifikasi: 0, rombel: 0, baru: 0, mutasi: 0, lulus: 0, putus: 0 };
  for (const r of rows) {
    if (r.school.status === "Negeri") t.negeri++; else t.swasta++;
    t.siswa += r.siswa; t.laki += r.laki; t.perempuan += r.perempuan; t.guru += r.guru; t.tendik += r.tendik; t.rombel += r.rombel;
    if (r.splitKnown) { t.splitSekolah++; t.guruASN += r.guruASN; t.guruNonASN += r.guruNonASN; t.sertifikasi += r.sertifikasi; }
    t.baru += r.year?.pesertaDidikBaru ?? 0; t.mutasi += r.year?.mutasi ?? 0; t.lulus += r.year?.lulus ?? 0; t.putus += r.year?.putusSekolah ?? 0;
  }
  return t;
}

export function groupMetrics(rows: readonly SchoolMetric[], key: (m: SchoolMetric) => string): { key: string; rows: SchoolMetric[]; total: Totals }[] {
  const map = new Map<string, SchoolMetric[]>();
  for (const r of rows) { const k = key(r); (map.get(k) ?? map.set(k, []).get(k)!).push(r); }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "id")).map(([k, v]) => ({ key: k, rows: v, total: totals(v) }));
}

export const ratio = (siswa: number, guru: number): number | null => (guru > 0 ? siswa / guru : null);

export const isOverThreshold = (siswa: number, guru: number, jenjang: Jenjang, settings: AppSettings): boolean => {
  const r = ratio(siswa, guru);
  return r !== null ? r > settings.ambangRasio[jenjang] : siswa > 0;
};

/** Tren total per tahun ajaran, hanya untuk tahun yang benar-benar memiliki data. */
export function trendByYear(schools: readonly School[], yearData: readonly YearData[], years: readonly string[], activeYear: string) {
  return years.filter((y) => yearData.some((d) => d.tahunAjaran === y)).map((ta) => {
    const t = totals(buildMetrics(schools, yearData, ta, ta === activeYear));
    return { tahunAjaran: ta, sekolah: t.sekolah, siswa: t.siswa, guru: t.guru, tendik: t.tendik };
  });
}


export function facilityDamage(schools: readonly School[]): { jumlah: number; rusak: number; baik: number } {
  let jumlah = 0, rusak = 0, baik = 0;
  for (const s of schools) { jumlah += s.fasilitasRingkas.jumlah; rusak += s.fasilitasRingkas.rusak; baik += s.fasilitasRingkas.baik; }
  return { jumlah, rusak, baik };
}

/** Kata pengantar teks otomatis: semua kalimat disusun dari angka aktual. */
export function generateInsight(kind: "sebaran" | "siswa" | "guru" | "rasio" | "kecamatan" | "tren" | "negeriSwasta" | "fasilitas", ctx: {
  rows: readonly SchoolMetric[]; settings: AppSettings; trend?: ReturnType<typeof trendByYear>;
}): string[] {
  const { rows, settings } = ctx;
  const t = totals(rows);
  if (t.sekolah === 0) return ["Tidak ada data pada filter yang dipilih."];
  const byKec = groupMetrics(rows, (m) => m.school.kecamatan);
  const top = <K extends keyof Totals>(k: K) => [...byKec].sort((a, b) => b.total[k] - a.total[k]);
  const out: string[] = [];
  switch (kind) {
    case "sebaran": {
      const [a, b] = top("sekolah");
      out.push(`Terdapat ${formatNumber(t.sekolah)} satuan pendidikan; ${a.key} memiliki paling banyak (${formatNumber(a.total.sekolah)} sekolah, ${formatPercent((a.total.sekolah / t.sekolah) * 100)}), disusul ${b.key} (${formatNumber(b.total.sekolah)}).`);
      const low = top("sekolah")[byKec.length - 1];
      out.push(`${low.key} memiliki jumlah paling sedikit (${formatNumber(low.total.sekolah)} sekolah).`);
      break;
    }
    case "siswa": {
      const [a] = top("siswa");
      out.push(`Total peserta didik ${formatNumber(t.siswa)} orang (laki-laki ${formatPercent((t.laki / (t.siswa || 1)) * 100)}, perempuan ${formatPercent((t.perempuan / (t.siswa || 1)) * 100)}).`);
      out.push(`${a.key} memiliki peserta didik terbanyak, yakni ${formatNumber(a.total.siswa)} orang (${formatPercent((a.total.siswa / (t.siswa || 1)) * 100)} dari total).`);
      break;
    }
    case "guru": {
      const [a] = top("guru");
      out.push(`Tercatat ${formatNumber(t.guru)} guru dan ${formatNumber(t.tendik)} tenaga kependidikan. ${a.key} memiliki guru terbanyak (${formatNumber(a.total.guru)}).`);
      break;
    }
    case "rasio": {
      const over = rows.filter((m) => isOverThreshold(m.siswa, m.guru, m.school.jenjang, settings));
      out.push(`Rasio rata-rata keseluruhan adalah 1:${formatDecimal(t.siswa / (t.guru || 1))}.`);
      out.push(`${formatNumber(over.length)} dari ${formatNumber(t.sekolah)} sekolah (${formatPercent((over.length / t.sekolah) * 100)}) melampaui ambang rasio yang dikonfigurasi.`);
      break;
    }
    case "kecamatan": {
      const [a] = top("siswa");
      const ratios = byKec.map((g) => ({ k: g.key, r: g.total.siswa / (g.total.guru || 1) })).sort((x, y) => y.r - x.r);
      out.push(`${a.key} memiliki peserta didik terbanyak; rasio siswa:guru tertinggi ada di ${ratios[0].k} (1:${formatDecimal(ratios[0].r)}) dan terendah di ${ratios[ratios.length - 1].k} (1:${formatDecimal(ratios[ratios.length - 1].r)}).`);
      break;
    }
    case "tren": {
      const tr = ctx.trend ?? [];
      if (tr.length >= 2) {
        const f = tr[0], l = tr[tr.length - 1];
        const ch = ((l.siswa - f.siswa) / (f.siswa || 1)) * 100;
        out.push(`Peserta didik berubah dari ${formatNumber(f.siswa)} (${f.tahunAjaran}) menjadi ${formatNumber(l.siswa)} (${l.tahunAjaran}), ${ch >= 0 ? "naik" : "turun"} ${formatPercent(Math.abs(ch))}.`);
      } else {
        out.push(`Data baru tersedia untuk satu tahun ajaran${tr[0] ? ` (${tr[0].tahunAjaran})` : ""}, sehingga perkembangan antar tahun belum dapat dihitung.`);
      }
      break;
    }
    case "negeriSwasta":
      out.push(`${formatNumber(t.negeri)} sekolah berstatus negeri (${formatPercent((t.negeri / t.sekolah) * 100)}) dan ${formatNumber(t.swasta)} swasta (${formatPercent((t.swasta / t.sekolah) * 100)}).`);
      {
        const sn = rows.filter((m) => m.school.status === "Negeri").reduce((a, m) => a + m.siswa, 0);
        out.push(`Sekolah negeri menampung ${formatPercent((sn / (t.siswa || 1)) * 100)} peserta didik.`);
      }
      break;
    case "fasilitas": {
      const fd = facilityDamage(rows.map((m) => m.school));
      const withClass = rows.filter((m) => m.school.fasilitasRingkas.adaRuangKelas).length;
      out.push(`Dari ${formatNumber(fd.jumlah)} unit fasilitas yang dilaporkan, ${formatNumber(fd.rusak)} (${formatPercent((fd.rusak / (fd.jumlah || 1)) * 100)}) dalam kondisi rusak. Data ruang kelas dan perpustakaan baru tersedia pada ${formatNumber(withClass)} sekolah hasil pendataan yang telah disetujui.`);
      break;
    }
  }
  return out;
}
