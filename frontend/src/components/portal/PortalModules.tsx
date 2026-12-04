"use client";

import { uploadDocumentAction, visitShopAction, type PortalActionState } from "@/actions/portal";
import { PortalDeliveryCard } from "@/components/portal/PortalDeliveryCard";
import { PortalPersonsCard } from "@/components/portal/PortalPersonsCard";
import {
  IconCalendar,
  IconCart,
  IconCheck,
  IconDocument,
  IconDownload,
  IconExternal,
  IconUpload,
} from "@/components/portal/portal-icons";
import { formatCremationLong } from "@/lib/portal-format";
import type { PortalCase } from "@/lib/portal-types";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type CardAccent = "sky" | "gold";

const STAGE_TO_MODULE: Record<string, string> = {
  contract_signature: "mod-contract",
  document_upload: "mod-documents",
  document_authorization: "mod-persons",
  civil_registry: "mod-registry",
  cremation_date: "mod-cremation",
  urn_selection: "mod-urn",
  anfora_delivery: "mod-delivery",
  obituary: "mod-obituary",
};

function PortalCard({
  id,
  title,
  accent = "gold",
  stageActive,
  children,
}: {
  id: string;
  title: string;
  accent?: CardAccent;
  stageActive?: boolean;
  children: React.ReactNode;
}) {
  const accentClass = accent === "sky" ? "portal-card--accent-sky" : "portal-card--accent-gold";
  return (
    <article
      id={id}
      className={`portal-card scroll-mt-36 ${accentClass} ${stageActive ? "portal-card--stage-active" : ""}`}
    >
      <h2 className="portal-card-title">{title}</h2>
      <div className="portal-card-body">{children}</div>
    </article>
  );
}

function NavyButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { className = "", ...rest } = props;
  return <button {...rest} className={`portal-btn ${className}`} />;
}

function NavyLink({
  href,
  children,
  icon,
  target,
  rel,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  icon?: "download" | "cart" | "external";
  target?: string;
  rel?: string;
  className?: string;
}) {
  const Icon = icon === "cart" ? IconCart : icon === "external" ? IconExternal : IconDownload;
  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className={`portal-btn inline-flex items-center gap-2 ${className}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {children}
    </a>
  );
}

function StatusOk({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 font-sans text-sm font-semibold text-moss">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-moss/15 text-moss">
        <IconCheck className="h-4 w-4" />
      </span>
      {children}
    </p>
  );
}

function DocPlaceholder({ done }: { done?: boolean }) {
  return (
    <div className="portal-doc-placeholder" aria-hidden>
      <IconDocument className="h-16 w-16 text-ink/25" />
      {done ? (
        <span className="portal-doc-placeholder-check">
          <IconCheck className="h-4 w-4" />
        </span>
      ) : null}
    </div>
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
    <div className="portal-row-wrap">
      <div className="portal-row">
        <MotionLabel label={label} uploaded={uploaded} filename={filename} />
        <form
          className="shrink-0"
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
            onChange={(event) => {
              const form = event.currentTarget.form;
              if (form && event.currentTarget.files?.length) form.requestSubmit();
            }}
          />
          <label
            htmlFor={`upload-${kind}`}
            className="portal-btn portal-btn--compact inline-flex cursor-pointer"
          >
            <IconUpload className="h-4 w-4" />
            {pending ? "…" : uploaded ? t("documents.replaceShort") : t("documents.uploadShort")}
          </label>
        </form>
      </div>
      {feedback && !feedback.ok ? (
        <p className="text-xs text-danger" role="alert">
          {t("documents.error")}
        </p>
      ) : null}
      {feedback?.ok ? (
        <p className="text-xs text-moss" role="status">
          {t("documents.success")}
        </p>
      ) : null}
    </div>
  );
}

function MotionLabel({
  label,
  uploaded,
  filename,
}: {
  label: string;
  uploaded: boolean;
  filename: string | null;
}) {
  return (
    <div className="flex items-start gap-2">
      {uploaded ? (
        <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-moss/15 text-moss">
          <IconCheck className="h-3.5 w-3.5" />
        </span>
      ) : null}
      <div>
        <p className="font-sans text-sm font-semibold text-ink">{label}</p>
        {uploaded && filename ? (
          <p className="mt-0.5 max-w-[12rem] truncate font-sans text-xs text-muted">{filename}</p>
        ) : null}
      </div>
    </div>
  );
}

export function PortalModules({
  data,
  currentStageKey,
}: {
  data: PortalCase;
  currentStageKey?: string | null;
}) {
  const activeModuleId = currentStageKey ? STAGE_TO_MODULE[currentStageKey] : null;
  const isActive = (id: string) => activeModuleId === id;
  const t = useTranslations("portal");
  const router = useRouter();
  const doc = (kind: string) => data.documents.find((d) => d.kind === kind);
  const [visitPending, startVisit] = useTransition();

  const cremationDate =
    data.cremation.published && data.cremation.scheduled_at
      ? formatCremationLong(data.cremation.scheduled_at)
      : null;

  const contractOk = Boolean(doc("contract_signed")?.available_to_client);
  const permitOk = Boolean(doc("burial_permit")?.available_to_client);

  return (
    <div className="portal-module-grid">
      <PortalCard
        id="mod-contract"
        title={t("modules.contract.title")}
        accent="sky"
        stageActive={isActive("mod-contract")}
      >
        <DocPlaceholder done={contractOk} />
        {contractOk ? <StatusOk>{t("modules.contract.signedOk")}</StatusOk> : null}
        <div className="portal-card-actions">
          {contractOk ? (
            <NavyLink
              href="/api/portal/download/contract_signed"
              icon="download"
              className="portal-btn--block"
            >
              {t("modules.contract.downloadShort")}
            </NavyLink>
          ) : (
            <p className="font-sans text-sm text-muted">{t("modules.contract.unavailable")}</p>
          )}
        </div>
      </PortalCard>

      <PortalCard
        id="mod-documents"
        title={t("modules.documents.title")}
        stageActive={isActive("mod-documents")}
      >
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

      <PortalPersonsCard
        persons={data.authorized_persons}
        title={t("modules.persons.titleLong")}
        stageActive={isActive("mod-persons")}
      />

      <PortalCard
        id="mod-registry"
        title={t("modules.registry.titleLong")}
        stageActive={isActive("mod-registry")}
      >
        <DocPlaceholder done={permitOk} />
        {permitOk ? <StatusOk>{t("modules.registry.ready")}</StatusOk> : null}
        <div className="portal-card-actions">
          {permitOk ? (
            <NavyLink
              href="/api/portal/download/burial_permit"
              icon="download"
              className="portal-btn--block"
            >
              {t("modules.registry.downloadShort")}
            </NavyLink>
          ) : (
            <p className="font-sans text-sm text-muted">{t("modules.registry.unavailable")}</p>
          )}
        </div>
      </PortalCard>

      <PortalCard
        id="mod-cremation"
        title={t("modules.cremation.title")}
        stageActive={isActive("mod-cremation")}
      >
        {cremationDate ? (
          <div className="rounded-md border border-gold/35 bg-gradient-to-b from-[#f6edd8] to-[#efe2c4] px-3 py-2.5">
            <p className="flex items-start gap-2 font-sans text-sm font-semibold leading-snug text-ink">
              <IconCalendar className="mt-0.5 h-5 w-5 shrink-0 text-gold-deep" />
              <span>
                {t("modules.cremation.dateBanner", { date: cremationDate })}
                <span className="mt-1 block font-normal text-muted">
                  {t("modules.cremation.legalNote")}
                </span>
              </span>
            </p>
          </div>
        ) : (
          <p className="font-sans text-sm text-muted">{t("modules.cremation.pending")}</p>
        )}
        <div className="portal-card-actions">
          {data.cremation.cert_available ? (
            <NavyLink
              href="/api/portal/download/cremation_cert"
              icon="download"
              className="portal-btn--block"
            >
              {t("modules.cremation.certShort")}
            </NavyLink>
          ) : (
            <p className="font-sans text-xs text-muted">{t("modules.cremation.certUnavailable")}</p>
          )}
        </div>
      </PortalCard>

      <PortalCard id="mod-urn" title={t("modules.urn.title")} stageActive={isActive("mod-urn")}>
        <p className="font-sans text-sm leading-relaxed text-muted">{t("modules.urn.message")}</p>
        <div className="relative my-1 aspect-[16/10] overflow-hidden rounded-md bg-line">
          <Image
            src="/images/service-signature.jpg"
            alt=""
            fill
            className="object-cover"
            sizes="(max-width:768px) 100vw, 280px"
          />
        </div>
        <div className="portal-card-actions flex flex-col gap-2">
          <NavyLink
            href={data.urn.shop_url}
            target="_blank"
            rel="noopener noreferrer"
            icon="cart"
            className="portal-btn--block"
          >
            {t("modules.urn.shop")}
          </NavyLink>
          {!data.urn.shop_visited ? (
            <NavyButton
              type="button"
              disabled={visitPending}
              className="portal-btn--outline portal-btn--block"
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

      <PortalDeliveryCard
        title={t("modules.delivery.title")}
        delivery={data.delivery}
        stageActive={isActive("mod-delivery")}
      />

      <PortalCard id="mod-obituary" title={t("modules.obituary.title")} stageActive={isActive("mod-obituary")}>
        <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-line">
          <Image src="/images/lily.jpg" alt="" fill className="object-cover" sizes="280px" />
        </div>
        <p className="font-sans text-sm leading-relaxed text-muted">{t("modules.obituary.soon")}</p>
        <div className="portal-card-actions">
          <NavyButton
            type="button"
            disabled
            className="portal-btn--secondary portal-btn--block opacity-60"
          >
            <IconExternal className="h-4 w-4" />
            {t("modules.obituary.view")}
          </NavyButton>
        </div>
      </PortalCard>
    </div>
  );
}