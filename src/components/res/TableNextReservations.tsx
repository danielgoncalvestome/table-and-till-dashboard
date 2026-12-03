import { useResRange } from "@/components/res/data";
import { STATUS_LABEL, hhmm, type ResStatus } from "@/lib/reservations";
import { useWorkspaceCopy } from "@/lib/i18n";

const HORIZON_MS = 14 * 86400000;
const KEEP = ["pending", "confirmed", "seated"];

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" });

/** Upcoming reservations held by one table, over the next two weeks. */
export function TableNextReservations({ tableId }: { tableId: string }) {
  const c = useWorkspaceCopy();
  const from = new Date();
  const to = new Date(from.getTime() + HORIZON_MS);
  const { data = [] } = useResRange(from.toISOString(), to.toISOString(), `table-${tableId}`);
  const next = data.filter((x) => x.table_id === tableId && KEEP.includes(x.status));
  if (!next.length) return <p className="mt-3 text-xs text-muted-foreground">{c.noNextReservations}</p>;
  return (
    <div className="mt-3 space-y-1.5">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {c.nextReservations} ({next.length})
      </div>
      <div className="max-h-48 space-y-1.5 overflow-y-auto">
        {next.map((x) => (
          <div key={x.id} className="rounded-md border px-2 py-1.5 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>
                {dayLabel(x.starts_at)} · {hhmm(x.starts_at)}–{hhmm(x.ends_at)}
              </span>
              <span>{STATUS_LABEL[x.status as ResStatus] ?? x.status}</span>
            </div>
            <p className="truncate">
              {x.name} · {x.party} {c.party.toLowerCase()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
