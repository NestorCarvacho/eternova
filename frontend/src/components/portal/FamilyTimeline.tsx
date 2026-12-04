import { formatDateShort } from "@/lib/portal-format";
import type { TimelineStage } from "@/lib/portal-types";

type Labels = Record<string, string>;

export function FamilyTimeline({
  stages,
  labels,
}: {
  stages: TimelineStage[];
  labels: Labels;
}) {
  return (
    <ol className="portal-timeline grid gap-4 md:grid-cols-4 lg:grid-cols-8">
      {stages.map((stage, index) => {
        const dateLabel = formatDateShort(stage.display_date);
        return (
          <li
            key={stage.stage_key}
            className={`portal-timeline-step rounded-2xl border p-3 text-center ${
              stage.is_current
                ? "border-gold bg-paper shadow-sm"
                : stage.completed
                  ? "border-moss/30 bg-white/80"
                  : "border-line bg-white/60"
            }`}
          >
            <span className="mb-2 block font-sans text-xs font-semibold text-muted">
              {index + 1}
            </span>
            <p className="font-sans text-sm font-semibold leading-snug text-ink">
              {labels[stage.stage_key] ?? stage.stage_key}
            </p>
            {dateLabel ? (
              <p className="mt-2 font-sans text-xs text-muted">{dateLabel}</p>
            ) : (
              <p className="mt-2 font-sans text-xs text-muted">—</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}