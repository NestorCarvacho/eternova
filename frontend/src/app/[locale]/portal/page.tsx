import { FamilyTimeline } from "@/components/portal/FamilyTimeline";
import { PortalModules } from "@/components/portal/PortalModules";
import { redirect } from "@/i18n/navigation";
import { fetchPortalCase } from "@/lib/portal-api";
import type { PortalCase } from "@/lib/portal-types";
import { getPortalToken } from "@/lib/portal-session";
import { getLocale, getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

const STAGE_LABEL_KEYS = [
  "contract_signature",
  "document_upload",
  "document_authorization",
  "civil_registry",
  "cremation_date",
  "urn_selection",
  "anfora_delivery",
  "obituary",
] as const;

export async function generateMetadata() {
  const t = await getTranslations("portal");
  return { title: t("metaTitle") };
}

export default async function PortalPage() {
  const locale = await getLocale();
  const token = await getPortalToken();
  if (!token) {
    redirect({ href: "/portal/ingreso", locale });
  }
  const sessionToken = token as string;

  let caseData;
  try {
    caseData = await fetchPortalCase(sessionToken);
  } catch {
    redirect({ href: "/portal/ingreso", locale });
  }
  if (!caseData) {
    redirect({ href: "/portal/ingreso", locale });
  }
  const portalCase = caseData as PortalCase;

  const t = await getTranslations("portal");
  const stageLabels = Object.fromEntries(
    STAGE_LABEL_KEYS.map((key) => [key, t(`timeline.${key}`)]),
  );

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 md:px-6 md:py-10">
      <section className="rounded-3xl border border-line bg-gradient-to-br from-paper to-cream p-6 md:p-10">
        <p className="font-sans text-sm font-semibold uppercase tracking-wide text-gold-deep">
          {t("eyebrow")}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink md:text-4xl">{t("title")}</h1>
        {portalCase.deceased_name ? (
          <p className="mt-3 font-sans text-lg text-muted">{portalCase.deceased_name}</p>
        ) : null}
      </section>

      <section aria-labelledby="portal-timeline-heading">
        <h2 id="portal-timeline-heading" className="mb-4 font-display text-2xl text-ink">
          {t("timelineHeading")}
        </h2>
        <FamilyTimeline stages={portalCase.timeline} labels={stageLabels} />
      </section>

      <nav aria-label={t("modulesNav")} className="flex flex-wrap gap-2">
        {[
          ["mod-contract", t("modules.contract.title")],
          ["mod-documents", t("modules.documents.title")],
          ["mod-persons", t("modules.persons.title")],
          ["mod-registry", t("modules.registry.title")],
          ["mod-cremation", t("modules.cremation.title")],
          ["mod-urn", t("modules.urn.title")],
          ["mod-delivery", t("modules.delivery.title")],
          ["mod-obituary", t("modules.obituary.title")],
        ].map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-full border border-line bg-white px-4 py-2 font-sans text-sm font-semibold text-ink"
          >
            {label}
          </a>
        ))}
      </nav>

      <PortalModules data={portalCase} />
    </main>
  );
}