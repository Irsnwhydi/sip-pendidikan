import { api } from "@/lib/api";
import { siteConfig } from "@/config/site";
import type { AdminAction, FormDetail, FormEvent, FormSummary } from "@/types/pendataan";
import type { School } from "@/types";
import { usePendataanStore } from "@/stores/pendataan-store";
import { refresh } from "./_core";

/** URL lengkap link formulir. Atur NEXT_PUBLIC_APP_URL agar link yang dikirim memakai alamat publik situs. */
export const buildFormUrl = (path: string): string => `${(process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "")}${path}`;

export function formMessage(name: string, url: string, expiresAt: string): string {
  const batas = new Date(expiresAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  return `Yth. Kepala/Operator ${name},\n\n${siteConfig.agency} meminta Bapak/Ibu mengisi formulir pendataan sekolah melalui link berikut (tanpa login):\n${url}\n\nBatas pengisian: ${batas}. Formulir dapat disimpan sebagai draft dan dilanjutkan kembali.\n\nTerima kasih.`;
}

export function whatsappUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
export const mailtoUrl = (email: string, subject: string, text: string): string => `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;

export const pendataanService = {
  list: () => api<{ forms: FormSummary[] }>("/api/pendataan/forms").then((r) => r.forms),
  detail: (id: string) => api<{ form: FormDetail }>(`/api/pendataan/forms/${id}`).then((r) => r.form),
  events: () => api<{ events: (FormEvent & { schoolName: string })[] }>("/api/pendataan/events").then((r) => r.events),

  async create(school: School, input: { days: number; wa: string; email: string }): Promise<FormDetail> {
    const { form } = await api<{ form: FormDetail }>("/api/pendataan/forms", { method: "POST", body: JSON.stringify({ schoolId: school.id, ...input }) });
    void usePendataanStore.getState().refresh();
    return form;
  },

  async act(id: string, a: AdminAction): Promise<FormDetail> {
    const { form } = await api<{ form: FormDetail }>(`/api/pendataan/forms/${id}/action`, { method: "POST", body: JSON.stringify(a) });
    // Persetujuan mengubah data sekolah; muat ulang di latar belakang agar dialog tidak menunggu.
    if (a.action === "approve") void refresh(true).catch(() => undefined);
    void usePendataanStore.getState().refresh();
    return form;
  },
};
