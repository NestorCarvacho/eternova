"use client";

import {
  removePersonAction,
  saveDeliveryAction,
  savePersonAction,
  uploadDocumentAction,
  visitShopAction,
  type PortalActionState,
} from "@/actions/portal";
import { formatCremationLong } from "@/lib/portal-format";
import type { PortalCase } from "@/lib/portal-types";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-3xl border border-line bg-paper p-6 shadow-sm md:p-8"
    >
      <h2 className="font-display text-2xl font-semibold text-ink md:text-3xl">{title}</h2>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { className = "", ...rest } = props;
  return (
    <button
      type="button"
      {...rest}
      className={`motion-press rounded-full bg-ink px-6 py-3 font-sans text-base font-semibold text-cream disabled:opacity-50 ${className}`}
    />
  );
}

function SecondaryLink({
  href,
  children,
  target,
  rel,
}: {
  href: string;
  children: React.ReactNode;
  target?: string;
  rel?: string;
}) {
  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className="motion-press inline-flex rounded-full border-2 border-ink px-6 py-3 font-sans text-base font-semibold text-ink"
    >
      {children}
    </a>
  );
}

function DownloadBlock({
  label,
  available,
  kind,
  unavailableText,
}: {
  label: string;
  available: boolean;
  kind: string;
  unavailableText: string;
}) {
  if (available) {
    return (
      <SecondaryLink href={`/api/portal/download/${kind}`}>{label}</SecondaryLink>
    );
  }
  return (
    <p className="rounded-xl bg-cream px-4 py-3 font-sans text-base text-muted" role="status">
      {unavailableText}
    </p>
  );
}

function UploadSlot({
  kind,
  label,
  uploaded,
  filename,
}: {
  kind: string;
  label: string;
  uploaded: boolean;
  filename: string | null;
}) {
  const t = useTranslations("portal.documents");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState<PortalActionState | null>(null);

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <p className="font-sans text-lg font-semibold text-ink">{label}</p>
      {uploaded && filename ? (
        <p className="mt-1 font-sans text-sm text-moss">
          {t("uploaded")}: {filename}
        </p>
      ) : null}
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const fd = new FormData(form);
          start(async () => {
            const result = await uploadDocumentAction(kind, fd);
            setFeedback(result);
            if (result.ok) router.refresh();
          });
        }}
      >
        <label className="motion-press cursor-pointer rounded-full bg-gold/20 px-4 py-3 text-center font-sans text-base font-semibold text-ink">
          {t("takePhoto")}
          <input
            name="file"
            type="file"
            accept="image/jpeg,application/pdf"
            capture="environment"
            className="sr-only"
            required={!uploaded}
          />
        </label>
        <PrimaryButton type="submit" disabled={pending} className="sm:self-center">
          {pending ? t("uploading") : t("upload")}
        </PrimaryButton>
      </form>
      {feedback && !feedback.ok ? (
        <p className="mt-2 font-sans text-sm text-danger" role="alert">
          {t("error")}
        </p>
      ) : null}
      {feedback?.ok ? (
        <p className="mt-2 font-sans text-sm text-moss" role="status">
          {t("success")}
        </p>
      ) : null}
    </div>
  );
}

export function PortalModules({ data }: { data: PortalCase }) {
  const t = useTranslations("portal");
  const router = useRouter();
  const doc = (kind: string) => data.documents.find((d) => d.kind === kind);

  const [personPending, startPerson] = useTransition();
  const [deliveryPending, startDelivery] = useTransition();
  const [personFeedback, setPersonFeedback] = useState<PortalActionState | null>(null);
  const [deliveryFeedback, setDeliveryFeedback] = useState<PortalActionState | null>(null);
  const [visitPending, startVisit] = useTransition();

  const cremationDate =
    data.cremation.published && data.cremation.scheduled_at
      ? formatCremationLong(data.cremation.scheduled_at)
      : null;

  return (
    <div className="space-y-6">
      <Section id="mod-contract" title={t("modules.contract.title")}>
        <DownloadBlock
          label={t("modules.contract.download")}
          available={Boolean(doc("contract_signed")?.available_to_client)}
          kind="contract_signed"
          unavailableText={t("modules.contract.unavailable")}
        />
      </Section>

      <Section id="mod-documents" title={t("modules.documents.title")}>
        <UploadSlot
          kind="death_cert"
          label={t("modules.documents.deathCert")}
          uploaded={Boolean(doc("death_cert")?.uploaded)}
          filename={doc("death_cert")?.filename ?? null}
        />
        <UploadSlot
          kind="applicant_id"
          label={t("modules.documents.applicantId")}
          uploaded={Boolean(doc("applicant_id")?.uploaded)}
          filename={doc("applicant_id")?.filename ?? null}
        />
        <UploadSlot
          kind="deceased_id"
          label={t("modules.documents.deceasedId")}
          uploaded={Boolean(doc("deceased_id")?.uploaded)}
          filename={doc("deceased_id")?.filename ?? null}
        />
      </Section>

      <Section id="mod-persons" title={t("modules.persons.title")}>
        <ul className="space-y-3">
          {data.authorized_persons.map((person) => (
            <li
              key={person.id}
              className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-sans text-lg font-semibold text-ink">{person.name}</p>
                <p className="font-sans text-base text-muted">
                  {person.relationship_label} · {person.phone}
                </p>
              </div>
              <PrimaryButton
                type="button"
                disabled={data.authorized_persons.length <= 1}
                onClick={() =>
                  startPerson(async () => {
                    await removePersonAction(person.id);
                    router.refresh();
                  })
                }
              >
                {t("modules.persons.remove")}
              </PrimaryButton>
            </li>
          ))}
        </ul>
        {data.authorized_persons.length < 8 ? (
          <form
            className="mt-4 grid gap-3 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              const fd = new FormData(event.currentTarget);
              startPerson(async () => {
                const result = await savePersonAction(fd);
                setPersonFeedback(result);
                if (result.ok) {
                  event.currentTarget.reset();
                  router.refresh();
                }
              });
            }}
          >
            <input
              name="name"
              required
              placeholder={t("modules.persons.name")}
              className="rounded-xl border border-line px-4 py-3 text-lg"
            />
            <input
              name="relationship"
              required
              placeholder={t("modules.persons.relationship")}
              className="rounded-xl border border-line px-4 py-3 text-lg"
            />
            <input
              name="phone"
              required
              placeholder={t("modules.persons.phone")}
              className="rounded-xl border border-line px-4 py-3 text-lg"
            />
            <PrimaryButton type="submit" disabled={personPending} className="md:col-span-3 md:w-fit">
              {t("modules.persons.add")}
            </PrimaryButton>
          </form>
        ) : null}
        {personFeedback && !personFeedback.ok ? (
          <p className="text-danger">{t("modules.persons.error")}</p>
        ) : null}
      </Section>

      <Section id="mod-registry" title={t("modules.registry.title")}>
        <DownloadBlock
          label={t("modules.registry.download")}
          available={Boolean(doc("burial_permit")?.available_to_client)}
          kind="burial_permit"
          unavailableText={t("modules.registry.unavailable")}
        />
      </Section>

      <Section id="mod-cremation" title={t("modules.cremation.title")}>
        {cremationDate ? (
          <p className="flex flex-wrap items-center gap-2 font-sans text-xl text-ink">
            <span aria-hidden>📅</span>
            {t("modules.cremation.scheduled", { date: cremationDate })}
          </p>
        ) : (
          <p className="font-sans text-base text-muted">{t("modules.cremation.pending")}</p>
        )}
        <DownloadBlock
          label={t("modules.cremation.cert")}
          available={data.cremation.cert_available}
          kind="cremation_cert"
          unavailableText={t("modules.cremation.certUnavailable")}
        />
      </Section>

      <Section id="mod-urn" title={t("modules.urn.title")}>
        <p className="font-sans text-lg text-ink">{t("modules.urn.message")}</p>
        <div className="flex flex-wrap gap-3">
          <SecondaryLink href={data.urn.shop_url} target="_blank" rel="noopener noreferrer">
            {t("modules.urn.shop")}
          </SecondaryLink>
          <PrimaryButton
            type="button"
            disabled={visitPending || data.urn.shop_visited}
            onClick={() =>
              startVisit(async () => {
                await visitShopAction();
                router.refresh();
              })
            }
          >
            {data.urn.shop_visited ? t("modules.urn.visited") : t("modules.urn.confirmVisit")}
          </PrimaryButton>
        </div>
      </Section>

      <Section id="mod-delivery" title={t("modules.delivery.title")}>
        {data.delivery.locked ? (
          <p className="rounded-xl bg-cream px-4 py-3 font-sans text-base text-muted">
            {t("modules.delivery.locked")}
          </p>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const fd = new FormData(event.currentTarget);
              startDelivery(async () => {
                const result = await saveDeliveryAction(fd);
                setDeliveryFeedback(result);
                if (result.ok) router.refresh();
              });
            }}
          >
            <fieldset className="flex flex-col gap-3 font-sans text-lg">
              <label className="flex items-center gap-3">
                <input type="radio" name="mode" value="pickup" defaultChecked required />
                {t("modules.delivery.pickup")}
              </label>
              <label className="flex items-center gap-3">
                <input type="radio" name="mode" value="delivery" />
                {t("modules.delivery.home")}
              </label>
            </fieldset>
            <input
              name="address"
              placeholder={t("modules.delivery.address")}
              className="rounded-xl border border-line px-4 py-3 text-lg"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="date" type="date" required className="rounded-xl border border-line px-4 py-3 text-lg" />
              <input name="time" type="time" required className="rounded-xl border border-line px-4 py-3 text-lg" />
            </div>
            <PrimaryButton type="submit" disabled={deliveryPending}>
              {t("modules.delivery.save")}
            </PrimaryButton>
          </form>
        )}
        {deliveryFeedback && !deliveryFeedback.ok ? (
          <p className="text-danger">{t("modules.delivery.error")}</p>
        ) : null}
      </Section>

      <Section id="mod-obituary" title={t("modules.obituary.title")}>
        <p className="font-sans text-lg text-muted">{t("modules.obituary.soon")}</p>
      </Section>
    </div>
  );
}