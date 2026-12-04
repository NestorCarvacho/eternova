"use client";

import { saveDeliveryAction, type PortalActionState } from "@/actions/portal";
import { IconCalendar } from "@/components/portal/portal-icons";
import type { PortalCase } from "@/lib/portal-types";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Panel = null | "address" | "schedule" | "pickup";

export function PortalDeliveryCard({
  title,
  delivery,
  stageActive,
}: {
  title: string;
  delivery: PortalCase["delivery"];
  stageActive?: boolean;
}) {
  const t = useTranslations("portal");
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>(null);
  const [mode, setMode] = useState<"pickup" | "delivery">(
    delivery.mode === "pickup" ? "pickup" : "delivery",
  );
  const [address, setAddress] = useState(delivery.address ?? "");
  const [feedback, setFeedback] = useState<PortalActionState | null>(null);
  const [pending, start] = useTransition();

  const submit = (scheduledDate: string, scheduledTime: string) => {
    if (!scheduledDate || !scheduledTime) {
      setFeedback({ ok: false, message: "datetime" });
      return;
    }
    const scheduled_at = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString();
    start(async () => {
      const result = await saveDeliveryAction(
        objectToFormData({
          mode,
          address: mode === "delivery" ? address : "",
          date: scheduledDate,
          time: scheduledTime,
        }),
      );
      setFeedback(result);
      if (result.ok) {
        setPanel(null);
        router.refresh();
      }
    });
  };

  if (delivery.locked) {
    return (
      <article
        id="mod-delivery"
        className={`portal-card portal-card--accent-gold scroll-mt-36 ${stageActive ? "portal-card--stage-active" : ""}`}
      >
        <h2 className="portal-card-title">{title}</h2>
        <div className="portal-card-body">
          <p className="font-sans text-sm text-muted">{t("modules.delivery.locked")}</p>
          {delivery.scheduled_at ? (
            <p className="flex items-center gap-2 font-sans text-sm text-ink">
              <IconCalendar className="h-4 w-4 text-gold-deep" />
              {new Date(delivery.scheduled_at).toLocaleString("es-CL")}
            </p>
          ) : null}
        </div>
      </article>
    );
  }

  return (
    <article
      id="mod-delivery"
      className={`portal-card portal-card--accent-gold scroll-mt-36 ${stageActive ? "portal-card--stage-active" : ""}`}
    >
      <h2 className="portal-card-title">{title}</h2>
      <div className="portal-card-body">
        <DeliveryRow
          label={t("modules.delivery.rowAddress")}
          action={t("modules.delivery.btnEnter")}
          onClick={() => {
            setMode("delivery");
            setPanel("address");
          }}
        />
        <DeliveryRow
          label={t("modules.delivery.rowEditAddress")}
          action={t("modules.delivery.btnEdit")}
          variant="secondary"
          disabled={!address}
          onClick={() => {
            setMode("delivery");
            setPanel("address");
          }}
        />
        <DeliveryRow
          label={t("modules.delivery.pickup")}
          action={t("modules.delivery.btnSelect")}
          onClick={() => {
            setMode("pickup");
            setPanel("pickup");
          }}
        />
        <DeliveryRow
          label={t("modules.delivery.rowSchedule")}
          action={t("modules.delivery.btnSelect")}
          onClick={() => setPanel("schedule")}
        />

        {panel === "address" ? (
          <div className="space-y-2 rounded-md border border-line bg-cream/40 p-3">
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
              placeholder={t("modules.delivery.address")}
              className="portal-input min-h-[4rem] resize-y"
            />
            <ScheduleFields
              pending={pending}
              onSave={(date, time) => {
                if (address.trim().length < 5) {
                  setFeedback({ ok: false, message: "address" });
                  return;
                }
                setMode("delivery");
                submit(date, time);
              }}
            />
          </div>
        ) : null}

        {panel === "pickup" || panel === "schedule" ? (
          <div className="rounded-md border border-line bg-cream/40 p-3">
            <ScheduleFields pending={pending} onSave={(date, time) => submit(date, time)} />
          </div>
        ) : null}

        {feedback && !feedback.ok ? (
          <p className="text-xs text-danger">{t("modules.delivery.error")}</p>
        ) : null}
      </div>
    </article>
  );
}

function DeliveryRow({
  label,
  action,
  onClick,
  disabled,
  variant = "primary",
}: {
  label: string;
  action: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  const btnClass =
    variant === "secondary"
      ? "portal-btn portal-btn--secondary portal-btn--compact"
      : "portal-btn portal-btn--compact";
  return (
    <div className="portal-row">
      <p className="font-sans text-sm font-medium text-ink">{label}</p>
      <button type="button" className={btnClass} disabled={disabled} onClick={onClick}>
        {action}
      </button>
    </div>
  );
}

function ScheduleFields({
  pending,
  onSave,
}: {
  pending: boolean;
  onSave: (date: string, time: string) => void;
}) {
  const t = useTranslations("portal");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  return (
    <div className="space-y-2">
      <input
        type="date"
        required
        value={date}
        className="portal-input"
        onChange={(e) => setDate(e.target.value)}
      />
      <input
        type="time"
        required
        value={time}
        className="portal-input"
        onChange={(e) => setTime(e.target.value)}
      />
      <button
        type="button"
        disabled={pending}
        className="portal-btn w-full justify-center"
        onClick={() => onSave(date, time)}
      >
        {t("modules.delivery.saveShort")}
      </button>
    </div>
  );
}

function objectToFormData(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    fd.set(key, value);
  }
  return fd;
}