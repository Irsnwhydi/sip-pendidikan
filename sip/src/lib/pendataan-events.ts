export type EventGroup = "Pengiriman" | "Pengisian" | "Verifikasi";

export const EVENT_META: Record<string, { label: string; group: EventGroup }> = {
  dibuat: { label: "Formulir dibuat", group: "Pengiriman" },
  dikirim_whatsapp: { label: "Link dikirim (WhatsApp)", group: "Pengiriman" },
  dikirim_email: { label: "Link dikirim (email)", group: "Pengiriman" },
  dikirim_manual: { label: "Link dikirim (manual)", group: "Pengiriman" },
  link_disalin: { label: "Link disalin", group: "Pengiriman" },
  link_diperbarui: { label: "Link diperbarui", group: "Pengiriman" },
  dibuka: { label: "Link dibuka sekolah", group: "Pengisian" },
  pengisian_mulai: { label: "Pengisian dimulai", group: "Pengisian" },
  draft_disimpan: { label: "Draft disimpan", group: "Pengisian" },
  dikirim_sekolah: { label: "Data dikirim sekolah", group: "Pengisian" },
  verifikasi_mulai: { label: "Verifikasi dimulai", group: "Verifikasi" },
  disetujui: { label: "Data disetujui", group: "Verifikasi" },
  perbaikan_diminta: { label: "Perbaikan diminta", group: "Verifikasi" },
  diperpanjang: { label: "Batas waktu diperpanjang", group: "Verifikasi" },
};
