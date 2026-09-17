import { Truck, Clock } from "lucide-react";
import type { Availability } from "@/lib/data";

export function AvailabilityBadge({
  availability,
  leadTimeDays,
  compact,
}: {
  availability: Availability;
  leadTimeDays?: number;
  compact?: boolean;
}) {
  if (availability === "ready_to_ship") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-[color:var(--color-success)]/12 px-2 py-0.5 font-medium text-[color:var(--color-success)] ${
          compact ? "text-[9px]" : "text-[10px]"
        }`}
      >
        <Truck className="size-3" strokeWidth={2} />
        Ready to Ship
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-[color:var(--color-warning)]/15 px-2 py-0.5 font-medium text-[color:var(--color-warning)] ${
        compact ? "text-[9px]" : "text-[10px]"
      }`}
    >
      <Clock className="size-3" strokeWidth={2} />
      Pre-order{leadTimeDays ? ` · ${leadTimeDays}d` : ""}
    </span>
  );
}
