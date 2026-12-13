import { Logo } from "@/components/layout/Logo";
import { siteConfig } from "@/config/site";
import { formatDate } from "@/lib/format";
import type { ReportData } from "@/lib/reports";
import type { AppSettings } from "@/types";

/** Pratinjau dokumen resmi: kop surat, judul, nomor, tabel, blok tanda tangan (placeholder), tanggal cetak. */
export function ReportDocument({ title, periode, filters, data, nomor, instansi }: { title: string; periode: string; filters: string; data: ReportData; nomor: string; instansi: AppSettings["instansi"] }) {
  const al = (i: number) => (i >= data.numericFrom ? "text-right tabular-nums" : "text-left");
  return (
    <article className="print-area mx-auto w-full max-w-[210mm] rounded-lg border bg-white p-8 text-[13px] text-black shadow-card print:max-w-none print:p-0" aria-label={`Pratinjau ${title}`}>
      <header className="flex items-center gap-4 border-b-2 border-black pb-3">
        <Logo size={64} />
        <div className="flex-1 text-center leading-tight">
          <p className="text-sm font-semibold uppercase">Pemerintah {siteConfig.city}</p>
          <p className="text-base font-bold uppercase">{instansi.nama || siteConfig.agency}</p>
          <p className="text-xs">{[instansi.alamat, instansi.telepon && `Telepon ${instansi.telepon}`, instansi.email].filter(Boolean).join(" · ") || "Alamat kantor belum diisi (Pengaturan → Identitas instansi)"}</p>
        </div>
      </header>
      <div className="my-5 text-center">
        <h2 className="text-base font-bold uppercase">{title}</h2>
        <p className="text-xs">Nomor: {nomor}</p>
        <p className="text-xs">Tahun ajaran {periode}{filters ? ` · ${filters}` : ""}</p>
      </div>
      <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full border-collapse text-xs">
        <thead><tr>{data.headers.map((h, i) => <th key={h} className={`border border-black bg-neutral-100 px-2 py-1 ${al(i)}`}>{h}</th>)}</tr></thead>
        <tbody>
          {data.rows.map((r, ri) => <tr key={ri}>{r.map((c, i) => <td key={i} className={`border border-black px-2 py-1 align-top ${al(i)}`}>{typeof c === "number" ? c.toLocaleString("id-ID") : c}</td>)}</tr>)}
          {data.total && <tr className="font-bold">{data.total.map((c, i) => <td key={i} className={`border border-black bg-neutral-100 px-2 py-1 ${al(i)}`}>{typeof c === "number" ? c.toLocaleString("id-ID") : c}</td>)}</tr>}
        </tbody>
      </table>
      </div>
      {data.rows.length === 0 && <p className="py-6 text-center text-xs">Tidak ada data pada filter yang dipilih.</p>}
      <footer className="mt-10 flex justify-end">
        <div className="w-64 text-center text-xs">
          <p>Pontianak, {formatDate(new Date())}</p>
          <p>Kepala Dinas</p>
          <div className="h-16" />
          <p className="font-semibold underline">{instansi.kepalaDinas || "(nama pejabat belum diisi)"}</p>
          <p>{instansi.nip ? `NIP ${instansi.nip}` : "NIP (belum diisi)"}</p>
        </div>
      </footer>
      <p className="mt-6 text-[10px] text-neutral-600">Dicetak dari {siteConfig.name} pada {formatDate(new Date(), "d MMMM yyyy, HH.mm")}.</p>
    </article>
  );
}
