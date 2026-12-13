"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ApiClientError } from "@/lib/api";
import { AKREDITASI_LIST, KECAMATAN_LIST } from "@/lib/constants";
import { BENTUK_LIST, schoolFormSchema, toSchoolPayload, type SchoolFormValues } from "@/lib/schemas";
import { schoolService } from "@/services";
import type { School } from "@/types";

const empty: SchoolFormValues = {
  nama: "", bentuk: "SD", status: "Negeri", alamat: "", kecamatan: KECAMATAN_LIST[0], npsn: "", kelurahan: "", kodePos: "", lat: "", lng: "",
  kepalaSekolah: "", akreditasi: "Belum", tahunBerdiri: "", telepon: "", email: "",
};

const fromSchool = (s: School): SchoolFormValues => ({
  nama: s.nama, bentuk: s.bentuk, status: s.status, alamat: s.alamat, kecamatan: s.kecamatan, npsn: s.npsn ?? "", kelurahan: s.kelurahan ?? "", kodePos: s.kodePos ?? "",
  lat: s.lat === null ? "" : String(s.lat), lng: s.lng === null ? "" : String(s.lng), kepalaSekolah: s.kepalaSekolah, akreditasi: s.akreditasi,
  tahunBerdiri: s.tahunBerdiri === null ? "" : String(s.tahunBerdiri), telepon: s.telepon ?? "", email: s.email ?? "",
});

export function SchoolForm({ open, onOpenChange, school }: { open: boolean; onOpenChange: (o: boolean) => void; school?: School | null }) {
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<SchoolFormValues>({ resolver: zodResolver(schoolFormSchema), defaultValues: empty });
  useEffect(() => { if (open) reset(school ? fromSchool(school) : empty); }, [open, school, reset]);

  const onSubmit = async (values: SchoolFormValues) => {
    const payload = toSchoolPayload(values);
    try {
      if (school) await schoolService.update(school.id, payload); else await schoolService.create(payload);
      onOpenChange(false);
    } catch (e) {
      if (e instanceof ApiClientError && e.status === 409) setError("npsn", { message: e.message });
      else if (e instanceof ApiClientError && e.issues?.length) setError("nama", { message: e.issues.map((i) => i.message).join("; ") });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{school ? "Ubah Data Sekolah" : "Tambah Sekolah"}</DialogTitle>
          <DialogDescription>Jumlah peserta didik, guru, tendik, rombel, dan sarana diperbarui melalui menu Pendataan Sekolah.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field id="nama" label="Nama sekolah" error={errors.nama?.message} className="sm:col-span-2"><Input id="nama" aria-invalid={!!errors.nama} {...register("nama")} /></Field>
          <Field id="bentuk" label="Bentuk pendidikan" error={errors.bentuk?.message}><NativeSelect id="bentuk" {...register("bentuk")}>{BENTUK_LIST.map((j) => <option key={j}>{j}</option>)}</NativeSelect></Field>
          <Field id="status" label="Status" error={errors.status?.message}><NativeSelect id="status" {...register("status")}><option>Negeri</option><option>Swasta</option></NativeSelect></Field>
          <Field id="npsn" label="NPSN" hint="Opsional, 8 digit. Dapat dilengkapi sekolah lewat formulir." error={errors.npsn?.message}><Input id="npsn" inputMode="numeric" maxLength={8} aria-invalid={!!errors.npsn} {...register("npsn")} /></Field>
          <Field id="akreditasi" label="Akreditasi" error={errors.akreditasi?.message}><NativeSelect id="akreditasi" {...register("akreditasi")}>{AKREDITASI_LIST.map((a) => <option key={a}>{a}</option>)}</NativeSelect></Field>
          <Field id="alamat" label="Alamat" error={errors.alamat?.message} className="sm:col-span-2"><Input id="alamat" aria-invalid={!!errors.alamat} {...register("alamat")} /></Field>
          <Field id="kecamatan" label="Kecamatan" error={errors.kecamatan?.message}><NativeSelect id="kecamatan" {...register("kecamatan")}>{KECAMATAN_LIST.map((k) => <option key={k}>{k}</option>)}</NativeSelect></Field>
          <Field id="kelurahan" label="Kelurahan" error={errors.kelurahan?.message}><Input id="kelurahan" {...register("kelurahan")} /></Field>
          <Field id="kodePos" label="Kode pos" error={errors.kodePos?.message}><Input id="kodePos" inputMode="numeric" maxLength={5} aria-invalid={!!errors.kodePos} {...register("kodePos")} /></Field>
          <Field id="tahunBerdiri" label="Tahun berdiri" error={errors.tahunBerdiri?.message}><Input id="tahunBerdiri" inputMode="numeric" maxLength={4} aria-invalid={!!errors.tahunBerdiri} {...register("tahunBerdiri")} /></Field>
          <Field id="lat" label="Lintang (lat)" hint="Opsional; isi bersama bujur" error={errors.lat?.message}><Input id="lat" inputMode="decimal" aria-invalid={!!errors.lat} {...register("lat")} /></Field>
          <Field id="lng" label="Bujur (lng)" error={errors.lng?.message}><Input id="lng" inputMode="decimal" aria-invalid={!!errors.lng} {...register("lng")} /></Field>
          <Field id="kepalaSekolah" label="Kepala sekolah" error={errors.kepalaSekolah?.message}><Input id="kepalaSekolah" {...register("kepalaSekolah")} /></Field>
          <Field id="telepon" label="Telepon" error={errors.telepon?.message}><Input id="telepon" type="tel" {...register("telepon")} /></Field>
          <Field id="email" label="Email" error={errors.email?.message} className="sm:col-span-2"><Input id="email" type="email" {...register("email")} /></Field>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? <><Loader2 className="animate-spin" /> Menyimpan...</> : "Simpan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
