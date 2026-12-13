import type { Akreditasi, Jenjang, StatusSekolah } from "@/types";

export const PENDATAAN_STATUS = ["Belum Dikirim", "Menunggu Pengisian", "Sedang Diisi", "Sudah Dikirim", "Menunggu Verifikasi", "Perlu Perbaikan", "Disetujui"] as const;
export type PendataanStatus = (typeof PENDATAAN_STATUS)[number];

/** Identitas sekolah yang disalin ke formulir saat link dibuat (hanya admin yang dapat membuatnya). */
export interface SchoolSnapshot {
  id: string; npsn: string | null; nama: string; jenjang: Jenjang; status: StatusSekolah; alamat: string;
  kecamatan: string; kelurahan: string | null; kepalaSekolah: string; akreditasi: Akreditasi;
}

export interface FormEvent {
  id: number; formId: string; at: string; actor: "admin" | "sekolah" | "sistem"; type: string; detail: string;
}

export interface FormSummary {
  id: string; schoolId: string; npsn: string | null; schoolName: string; school: SchoolSnapshot;
  status: PendataanStatus; progress: number; createdAt: string; sentAt: string | null; sentVia: string | null;
  expiresAt: string; expired: boolean; openedAt: string | null; lastSavedAt: string | null; submittedAt: string | null;
  verifiedAt: string | null; revisionNote: string | null; revisionCount: number; contactWa: string; contactEmail: string;
}

export interface FormDetail extends FormSummary {
  linkPath: string;
  draft: Record<string, unknown> | null;
  submitted: Record<string, unknown> | null;
  events: FormEvent[];
}

export interface PublicFormView {
  school: SchoolSnapshot; status: PendataanStatus; progress: number; expiresAt: string; expired: boolean;
  locked: boolean; lockReason: string | null; revisionNote: string | null; submittedAt: string | null;
  lastSavedAt: string | null; data: Record<string, unknown> | null;
}

export type AdminAction =
  | { action: "sent"; via: "whatsapp" | "email" | "manual" }
  | { action: "copied" }
  | { action: "startVerify" }
  | { action: "approve"; catatan?: string }
  | { action: "requestRevision"; note: string; extendDays?: number }
  | { action: "extend"; days: number }
  | { action: "rotate" }
  | { action: "updateContact"; wa: string; email: string };
