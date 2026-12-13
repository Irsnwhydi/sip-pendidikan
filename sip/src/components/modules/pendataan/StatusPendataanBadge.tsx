import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { PendataanStatus } from "@/types/pendataan";

const VARIANT: Record<PendataanStatus, BadgeProps["variant"]> = {
  "Belum Dikirim": "neutral", "Menunggu Pengisian": "info", "Sedang Diisi": "default", "Sudah Dikirim": "info",
  "Menunggu Verifikasi": "warning", "Perlu Perbaikan": "danger", Disetujui: "success",
};

export function StatusPendataanBadge({ status, expired }: { status: PendataanStatus; expired?: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge variant={VARIANT[status]}>{status}</Badge>
      {expired && !["Sudah Dikirim", "Menunggu Verifikasi", "Disetujui"].includes(status) && <Badge variant="danger">Kedaluwarsa</Badge>}
    </span>
  );
}
