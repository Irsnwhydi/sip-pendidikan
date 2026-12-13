import { ReportTable } from "@/components/shared/ReportTable";
import { formatNumber } from "@/lib/format";
import { getPath, sumCond } from "@/lib/pendataan-schema";

const v = (d: unknown, p: string): string => { const x = getPath(d, p); return x === undefined || x === null || x === "" ? "-" : typeof x === "boolean" ? (x ? "Ada" : "Tidak ada") : typeof x === "number" ? formatNumber(x) : String(x); };

function Pairs({ data, items }: { data: unknown; items: [string, string][] }) {
  return <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">{items.map(([l, p]) => <div key={p} className="flex gap-2"><dt className="w-44 shrink-0 text-muted-foreground">{l}</dt><dd className="break-words font-medium">{v(data, p)}</dd></div>)}</dl>;
}

/** Tampilan baca-saja data pendataan yang dikirim sekolah. */
export function PendataanView({ data }: { data: Record<string, unknown> }) {
  const kelas = (getPath(data, "pesertaDidik.perKelas") as { kelas: string; laki: number; perempuan: number }[] | undefined) ?? [];
  const conds = [["Ruang kelas", "sarana.ruangKelas"], ["Perpustakaan", "sarana.perpustakaan"], ["Laboratorium", "sarana.laboratorium"], ["Sanitasi", "sarana.sanitasi"]] as const;
  return (
    <div className="space-y-5">
      <section><h3 className="mb-2 font-semibold">Identitas</h3><Pairs data={data} items={[["NPSN", "identitas.npsn"], ["Alamat", "identitas.alamat"], ["Kelurahan", "identitas.kelurahan"], ["Kode pos", "identitas.kodePos"], ["Telepon", "identitas.telepon"], ["Email", "identitas.email"], ["Kepala sekolah", "identitas.kepalaSekolah"], ["Tahun berdiri", "identitas.tahunBerdiri"], ["Akreditasi", "identitas.akreditasi"], ["Pengisi", "identitas.picNama"], ["Jabatan pengisi", "identitas.picJabatan"], ["Kontak pengisi", "identitas.picKontak"], ["Lintang", "identitas.lat"], ["Bujur", "identitas.lng"]]} /></section>
      <section><h3 className="mb-2 font-semibold">Peserta didik</h3>
        <ReportTable caption="Peserta didik per kelas" rows={kelas} total={{ kelas: "Total", laki: kelas.reduce((a, k) => a + k.laki, 0), perempuan: kelas.reduce((a, k) => a + k.perempuan, 0) }} columns={[{ header: "Kelas", value: (r) => r.kelas }, { header: "Laki-laki", align: "right", value: (r) => formatNumber(r.laki) }, { header: "Perempuan", align: "right", value: (r) => formatNumber(r.perempuan) }, { header: "Jumlah", align: "right", value: (r) => formatNumber(r.laki + r.perempuan) }]} />
        <div className="mt-2"><Pairs data={data} items={[["Peserta didik baru", "pesertaDidik.baru"], ["Mutasi keluar", "pesertaDidik.mutasi"], ["Putus sekolah", "pesertaDidik.putusSekolah"], ["Disabilitas", "pesertaDidik.disabilitas"]]} /></div></section>
      <section><h3 className="mb-2 font-semibold">Guru dan tendik</h3><Pairs data={data} items={[["Guru PNS", "guru.pns"], ["Guru PPPK", "guru.pppk"], ["Guru non-ASN", "guru.nonPns"], ["Bersertifikat pendidik", "guru.sertifikasi"], ["S1 ke atas", "guru.s1Keatas"], ["Tenaga kependidikan", "guru.tendik"], ["Rombongan belajar", "rombel.jumlah"]]} /></section>
      <section><h3 className="mb-2 font-semibold">Sarana dan prasarana</h3>
        <ReportTable caption="Kondisi sarana" rows={conds.map(([l, p]) => ({ l, p }))} columns={[{ header: "Sarana", value: (r) => r.l }, { header: "Jumlah", align: "right", value: (r) => formatNumber(sumCond(getPath(data, r.p))) }, { header: "Baik", align: "right", value: (r) => v(data, `${r.p}.baik`) }, { header: "Rusak ringan", align: "right", value: (r) => v(data, `${r.p}.rusakRingan`) }, { header: "Rusak sedang", align: "right", value: (r) => v(data, `${r.p}.rusakSedang`) }, { header: "Rusak berat", align: "right", value: (r) => v(data, `${r.p}.rusakBerat`) }]} />
        <div className="mt-2"><Pairs data={data} items={[["Meja siswa", "sarana.mejaSiswa"], ["Kursi siswa", "sarana.kursiSiswa"], ["Komputer", "sarana.komputer"], ["Listrik", "sarana.listrik"], ["Internet", "sarana.internet"]]} /></div></section>
      <section><h3 className="mb-2 font-semibold">Kebutuhan sekolah</h3><Pairs data={data} items={[["Tambahan guru", "kebutuhan.guru"], ["Ruang kelas baru", "kebutuhan.ruangKelas"], ["Rehab ruang kelas", "kebutuhan.rehabRuangKelas"], ["Mebeler", "kebutuhan.mebeler"], ["Toilet", "kebutuhan.sanitasi"], ["Lainnya", "kebutuhan.lainnya"], ["Catatan", "kebutuhan.catatan"]]} /></section>
    </div>
  );
}
