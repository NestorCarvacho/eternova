"use client";

import { removePersonAction, savePersonAction, type PortalActionState } from "@/actions/portal";
import type { AuthorizedPerson } from "@/lib/portal-types";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const SLOT_KEYS = ["slotPrincipal", "slotSuplente", "slotApoyo"] as const;

export function PortalPersonsCard({
  persons,
  title,
  stageActive,
}: {
  persons: AuthorizedPerson[];
  title: string;
  stageActive?: boolean;
}) {
  const t = useTranslations("portal");
  const router = useRouter();
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<PortalActionState | null>(null);
  const [pending, start] = useTransition();

  const slots = SLOT_KEYS.map((key, index) => {
    const person = persons[index];
    const presetRelationship = t(`modules.persons.${key}`);
    return { key, index, person, presetRelationship };
  });

  return (
    <article
      id="mod-persons"
      className={`portal-card portal-card--accent-gold scroll-mt-36 ${stageActive ? "portal-card--stage-active" : ""}`}
    >
      <h2 className="portal-card-title">{title}</h2>
      <div className="portal-card-body">
        <p className="font-sans text-xs leading-relaxed text-muted">{t("modules.persons.hint")}</p>
        <ul className="space-y-2">
          {slots.map(({ index, person, presetRelationship }) => (
            <li key={presetRelationship} className="portal-row">
              <div>
                <p className="font-sans text-sm font-semibold text-ink">
                  {person ? person.name : presetRelationship}
                </p>
                <p className="font-sans text-xs text-muted">
                  {person ? `${person.relationship_label} · ${person.phone}` : t("modules.persons.emptySlot")}
                </p>
              </div>
              {person ? (
                <button
                  type="button"
                  className="portal-btn portal-btn--secondary portal-btn--compact"
                  disabled={persons.length <= 1}
                  onClick={() =>
                    start(async () => {
                      await removePersonAction(person.id);
                      router.refresh();
                    })
                  }
                >
                  {t("modules.persons.remove")}
                </button>
              ) : (
                <button
                  type="button"
                  className="portal-btn portal-btn--compact"
                  onClick={() => setOpenSlot(openSlot === index ? null : index)}
                >
                  {t("modules.persons.addShort")}
                </button>
              )}
            </li>
          ))}
        </ul>

        {openSlot !== null && persons.length < 8 ? (
          <form
            className="mt-2 space-y-2 rounded-md border border-line bg-cream/40 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              const fd = new FormData(event.currentTarget);
              start(async () => {
                const result = await savePersonAction(fd);
                setFeedback(result);
                if (result.ok) {
                  setOpenSlot(null);
                  router.refresh();
                }
              });
            }}
          >
            <input type="hidden" name="relationship" value={slots[openSlot].presetRelationship} />
            <input name="name" required placeholder={t("modules.persons.name")} className="portal-input" />
            <input name="phone" required placeholder={t("modules.persons.phone")} className="portal-input" />
            <button type="submit" disabled={pending} className="portal-btn w-full justify-center">
              {t("modules.persons.saveSlot")}
            </button>
          </form>
        ) : null}

        {persons.length > SLOT_KEYS.length ? (
          <ul className="mt-2 space-y-2 border-t border-line pt-2">
            {persons.slice(SLOT_KEYS.length).map((person) => (
              <li key={person.id} className="portal-row">
                <MotionPerson name={person.name} detail={`${person.relationship_label} · ${person.phone}`} />
                <button
                  type="button"
                  className="portal-btn portal-btn--secondary portal-btn--compact"
                  onClick={() =>
                    start(async () => {
                      await removePersonAction(person.id);
                      router.refresh();
                    })
                  }
                >
                  {t("modules.persons.remove")}
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {feedback && !feedback.ok ? (
          <p className="text-xs text-danger">{t("modules.persons.error")}</p>
        ) : null}

        {persons.length < 8 && openSlot === null && persons.length >= SLOT_KEYS.length ? (
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer font-semibold text-ink-soft">{t("modules.persons.addExtra")}</summary>
            <ExtraPersonForm
              onDone={() => {
                setFeedback(null);
                router.refresh();
              }}
              setFeedback={setFeedback}
            />
          </details>
        ) : null}
      </div>
    </article>
  );
}

function MotionPerson({ name, detail }: { name: string; detail: string }) {
  return (
    <div>
      <p className="font-sans text-sm font-semibold text-ink">{name}</p>
      <p className="font-sans text-xs text-muted">{detail}</p>
    </div>
  );
}

function ExtraPersonForm({
  onDone,
  setFeedback,
}: {
  onDone: () => void;
  setFeedback: (s: PortalActionState | null) => void;
}) {
  const t = useTranslations("portal");
  const [pending, start] = useTransition();

  return (
    <form
      className="mt-2 space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        const fd = new FormData(event.currentTarget);
        start(async () => {
          const result = await savePersonAction(fd);
          setFeedback(result);
          if (result.ok) onDone();
        });
      }}
    >
      <input name="name" required placeholder={t("modules.persons.name")} className="portal-input" />
      <input
        name="relationship"
        required
        placeholder={t("modules.persons.relationship")}
        className="portal-input"
      />
      <input name="phone" required placeholder={t("modules.persons.phone")} className="portal-input" />
      <button type="submit" disabled={pending} className="portal-btn w-full justify-center">
        {t("modules.persons.addShort")}
      </button>
    </form>
  );
}