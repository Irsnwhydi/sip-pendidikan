import { DEFAULT_RASIO_AMBANG, TAHUN_AJARAN_DEFAULT } from "@/lib/constants";
import type { AppSettings } from "@/types";

export const DEFAULT_SETTINGS: AppSettings = {
  tahunAjaranAktif: TAHUN_AJARAN_DEFAULT,
  sidebarDefaultCollapsed: false,
  ambangRasio: { ...DEFAULT_RASIO_AMBANG },
  instansi: { nama: "Dinas Pendidikan dan Kebudayaan Kota Pontianak", alamat: "", telepon: "", email: "", kepalaDinas: "", nip: "", kodeSurat: "" },
};
