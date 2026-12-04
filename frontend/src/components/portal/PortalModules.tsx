"use client";

import {
  removePersonAction,
  saveDeliveryAction,
  savePersonAction,
  uploadDocumentAction,
  visitShopAction,
  type PortalActionState,
} from "@/actions/portal";
import { IconCheck, IconDownload } from "@/components/portal/portal-icons";
import { formatCremationLong } from "@/lib/portal-format";
import type { PortalCase } from "@/lib/portal-types";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

function PortalCard({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article id={id} className="portal-card scroll-mt-36">
      <h2 className="portal-card-title">{title}</h2>
      <div className="portal-card-body">{children}</div>
    </article>
  );
}

function NavyButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { className = "", ...rest } = props;
  return (
    <button type="button" {...rest} className={`portal-btn ${className}`} />
  );
}

function NavyLink({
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
    <a href={href} target={target} rel={rel} className="portal-btn inline-flex items-center gap-2">
      <IconDownload className="h-4 w-4" />
      {children}
    </a>
  );
}

function StatusOk({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 font-sans text-sm font-medium text-moss">
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-moss/15 text-moss">
        <IconCheck className="h-4 w-4" />
      </span>
      {children}
    </p>
  );
}

function UploadRow({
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
  const t = useTranslations("portal");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState<PortalActionState | null>(null);

  return (
    <div className="portal-row">
      <div>
        <p className="font-sans text-sm font-semibold text-ink">{label}</p>
        {uploaded && filename ? (
          <p className="mt-0.5 font-sans text-xs text-muted">{filename}</p>
        ) : null}
      </div>
      <form
        className="flex shrink-0 items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const fd = new FormData(event.currentTarget);
          start(async () => {
            const result = await uploadDocumentAction(kind, fd);
            setFeedback(result);
            if (result.ok) router.refresh();
          });
        }}
      >
        <input
          name="file"
          type="file"
          accept="image/jpeg,application/pdf"
          capture="environment"
          className="sr-only"
          id={`upload-${kind}`}
          required={!uploaded}
          onChange={(event) => {
            const form = event.currentTarget.form;
            if (form && event.currentTarget.files?.length) form.requestSubmit();
          }}
        />
        <label htmlFor={`upload-${kind}`} className="portal-btn cursor-pointer">
          {pending ? "…" : t("documents.uploadShort")}
        </label>
      </form>
      {feedback && !feedback.ok ? (
        <p className="col-span-2 text-xs text-danger" role="alert">
          {t("documents.error")}
        </p>
      ) : null}
      {feedback?.ok ? (
        <p className="col-span-2 text-xs text-moss" role="status">
          {t("documents.success")}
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

  const contractOk = Boolean(doc("contract_signed")?.available_to_client);

  return (
    <div className="portal-module-grid">
      <PortalCard id="mod-contract" title={t("modules.contract.title")}>
        {contractOk ? <StatusOk>{t("modules.contract.signedOk")}</StatusOk> : null}
        {contractOk ? (
          <NavyLink href="/api/portal/download/contract_signed">{t("modules.contract.downloadShort")}</NavyLink>
        ) : (
          <p className="font-sans text-sm text-muted">{t("modules.contract.unavailable")}</p>
        )}
      </PortalCard>

      <PortalCard id="mod-documents" title={t("modules.documents.title")}>
        <UploadRow
          kind="death_cert"
          label={t("modules.documents.deathCert")}
          uploaded={Boolean(doc("death_cert")?.uploaded)}
          filename={doc("death_cert")?.filename ?? null}
        />
        <UploadRow
          kind="applicant_id"
          label={t("modules.documents.applicantId")}
          uploaded={Boolean(doc("applicant_id")?.uploaded)}
          filename={doc("applicant_id")?.filename ?? null}
        />
        <UploadRow
          kind="deceased_id"
          label={t("modules.documents.deceasedId")}
          uploaded={Boolean(doc("deceased_id")?.uploaded)}
          filename={doc("deceased_id")?.filename ?? null}
        />
      </PortalCard>

      <PortalCard id="mod-persons" title={t("modules.persons.titleLong")}>
        <ul className="space-y-2">
          {data.authorized_persons.map((person) => (
            <li key={person.id} className="portal-row">
              <MotionCopy
                name={person.name}
                detail={`${person.relationship_label} · ${person.phone}`}
              />
              <NavyButton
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
              </NavyButton>
            </li>
          ))}
        </ul>
        {data.authorized_persons.length < 8 ? (
          <form
            className="mt-3 space-y-2 border-t border-line pt-3"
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
            <input name="name" required placeholder={t("modules.persons.name")} className="portal-input" />
            <input
              name="relationship"
              required
              placeholder={t("modules.persons.relationship")}
              className="portal-input"
            />
            <input name="phone" required placeholder={t("modules.persons.phone")} className="portal-input" />
            <NavyButton type="submit" disabled={personPending} className="w-full justify-center">
              {t("modules.persons.addShort")}
            </NavyButton>
          </form>
        ) : null}
        {personFeedback && !personFeedback.ok ? (
          <p className="text-xs text-danger">{t("modules.persons.error")}</p>
        ) : null}
      </PortalCard>

      <PortalCard id="mod-registry" title={t("modules.registry.titleLong")}>
        {doc("burial_permit")?.available_to_client ? <StatusOk>{t("modules.registry.ready")}</StatusOk> : null}
        {doc("burial_permit")?.available_to_client ? (
          <NavyLink href="/api/portal/download/burial_permit">{t("modules.registry.downloadShort")}</NavyLink>
        ) : (
          <p className="font-sans text-sm text-muted">{t("modules.registry.unavailable")}</p>
        )}
      </PortalCard>

      <PortalCard id="mod-cremation" title={t("modules.cremation.title")}>
        {cremationDate ? (
          <p className="rounded-md bg-gold/15 px-3 py-2 font-sans text-sm font-semibold leading-snug text-ink">
            {t("modules.cremation.dateBanner", { date: cremationDate })}
          </p>
        ) : (
          <p className="font-sans text-sm text-muted">{t("modules.cremation.pending")}</p>
        )}
        {data.cremation.cert_available ? (
          <NavyLink href="/api/portal/download/cremation_cert">{t("modules.cremation.certShort")}</NavyLink>
        ) : (
          <p className="font-sans text-xs text-muted">{t("modules.cremation.certUnavailable")}</p>
        )}
      </PortalCard>

      <PortalCard id="mod-urn" title={t("modules.urn.title")}>
        <p className="font-sans text-sm leading-relaxed text-muted">{t("modules.urn.message")}</p>
        <MotionUrnImage />
        <div className="flex flex-col gap-2">
          <NavyLink href={data.urn.shop_url} target="_blank" rel="noopener noreferrer">
            {t("modules.urn.shop")}
          </NavyLink>
          {!data.urn.shop_visited ? (
            <NavyButton
              type="button"
              disabled={visitPending}
              onClick={() =>
                startVisit(async () => {
                  await visitShopAction();
                  router.refresh();
                })
              }
            >
              {t("modules.urn.confirmVisit")}
            </NavyButton>
          ) : (
            <StatusOk>{t("modules.urn.visited")}</StatusOk>
          )}
        </div>
      </PortalCard>

      <PortalCard id="mod-delivery" title={t("modules.delivery.title")}>
        {data.delivery.locked ? (
          <p className="font-sans text-sm text-muted">{t("modules.delivery.locked")}</p>
        ) : (
          <form
            className="space-y-3"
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
            <label className="flex items-center gap-2 font-sans text-sm">
              <input type="radio" name="mode" value="pickup" defaultChecked required />
              {t("modules.delivery.pickup")}
            </label>
            <label className="flex items-center gap-2 font-sans text-sm">
              <input type="radio" name="mode" value="delivery" />
              {t("modules.delivery.home")}
            </label>
            <input name="address" placeholder={t("modules.delivery.address")} className="portal-input" />
            <input name="date" type="date" required className="portal-input" />
            <input name="time" type="time" required className="portal-input" />
            <NavyButton type="submit" disabled={deliveryPending} className="w-full justify-center">
              {t("modules.delivery.saveShort")}
            </NavyButton>
          </form>
        )}
        {deliveryFeedback && !deliveryFeedback.ok ? (
          <p className="text-xs text-danger">{t("modules.delivery.error")}</p>
        ) : null}
      </PortalCard>

      <PortalCard id="mod-obituary" title={t("modules.obituary.title")}>
        <div className="relative mb-3 aspect-[4/3] overflow-hidden rounded-md bg-line">
          <Image src="/images/lily.jpg" alt="" fill className="object-cover opacity-90" sizes="280px" />
        </div>
        <p className="font-sans text-sm text-muted">{t("modules.obituary.soon")}</p>
        <NavyButton type="button" disabled className="opacity-50">
          {t("modules.obituary.view")}
        </NavyButton>
      </PortalCard>
    </div>
  );
}

function MotionCopy({ name, detail }: { name: string; detail: string }) {
  return (
    <div>
      <p className="font-sans text-sm font-semibold text-ink">{name}</p>
      <p className="font-sans text-xs text-muted">{detail}</p>
    </div>
  );
}

function MotionUrnImage() {
  return (
    <div className="relative my-2 aspect-[16/10] overflow-hidden rounded-md bg-line">
      <Image
        src="/images/service-signature.jpg"
        alt=""
        fill
        className="object-cover"
        sizes="(max-width:768px) 100vw, 280px"
      />
    </div>
  );
}