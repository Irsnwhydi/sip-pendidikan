import { Badge } from "@/components/ui/badge";
import { EVENT_META } from "@/lib/pendataan-events";
import { formatDateTime } from "@/lib/format";
import type { FormEvent } from "@/types/pendataan";

const ACTOR = { admin: "Admin SIP", sekolah: "Sekolah", sistem: "Sistem" } as const;

export function EventList({ events, showSchool }: { events: (FormEvent & { schoolName?: string })[]; showSchool?: boolean }) {
  if (events.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">Belum ada riwayat.</p>;
  return (
    <ol className="space-y-3">
      {events.map((e) => {
        const m = EVENT_META[e.type];
        return (
          <li key={e.id} className="flex flex-col gap-1 rounded-md border bg-card p-3 text-sm sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2"><Badge variant={m?.group === "Verifikasi" ? "warning" : m?.group === "Pengisian" ? "default" : "info"}>{m?.group ?? "Lainnya"}</Badge><span className="font-medium">{m?.label ?? e.type}</span>{showSchool && e.schoolName && <span className="text-muted-foreground">· {e.schoolName}</span>}</div>
              <p className="text-muted-foreground">{e.detail}</p>
            </div>
            <div className="shrink-0 text-xs text-muted-foreground sm:text-right"><p>{formatDateTime(e.at)}</p><p>{ACTOR[e.actor]}</p></div>
          </li>
        );
      })}
    </ol>
  );
}
