import { formatDateShort } from "@/lib/portal-format";
import type { TimelineStage } from "@/lib/portal-types";
import { IconCheck } from "@/components/portal/portal-icons";

type Labels = Record<string, string>;

export function FamilyTimeline({
  stages,
  labels,
}: {
  stages: TimelineStage[];
  labels: Labels;
}) {
  return (
    <ol className="portal-timeline flex gap-0 overflow-x-auto pb-1">
      {stages.map((stage, index) => {
        const dateLabel = formatDateShort(stage.display_date);
        const isLast = index === stages.length - 1;
        const state = stage.is_current ? "current" : stage.completed ? "done" : "pending";

        return (
          <li
            key={stage.stage_key}
            className={`portal-timeline-item min-w-[7.5rem] flex-1 ${state} ${isLast ? "" : "portal-timeline-item--trail"}`}
          >
            <div className="portal-timeline-node">
              <span className="portal-timeline-badge" aria-hidden>
                {stage.is_current ? (
                  index + 1
                ) : stage.completed ? (
                  <IconCheck className="h-4 w-4" />
                ) : (
                  index + 1
                )}
              </span>
              <p className="portal-timeline-label">{labels[stage.stage_key] ?? stage.stage_key}</p>
              <p className="portal-timeline-date">{dateLabel ?? "—"}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}