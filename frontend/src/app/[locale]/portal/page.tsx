import { FamilyTimeline } from "@/components/portal/FamilyTimeline";
import { PortalFooter } from "@/components/portal/PortalFooter";
import { PortalHero } from "@/components/portal/PortalHero";
import { PortalModules } from "@/components/portal/PortalModules";
import { PortalTopBar } from "@/components/portal/PortalTopBar";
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

function familyLabelFromCase(portalCase: PortalCase, fallback: string): string {
  const primary = portalCase.authorized_persons[0]?.name?.trim();
  if (!primary) return fallback;
  const parts = primary.split(/\s+/);
  const surname = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  return `Familia ${surname}`;
}

export default async function PortalPage() {
  const locale = await getLocale();
  const token = await getPortalToken();
  if (!token) {
    redirect({ href: "/portal/ingreso", locale });
  }

  let caseData;
  try {
    caseData = await fetchPortalCase(token as string);
  } catch {
    redirect({ href: "/portal/ingreso", locale });
  }
  if (!caseData) {
    redirect({ href: "/portal/ingreso", locale });
  }
  const portalCase = caseData as PortalCase;
  const currentStageKey =
    portalCase.timeline.find((stage) => stage.is_current)?.stage_key ?? null;

  const t = await getTranslations("portal");
  const stageLabels = Object.fromEntries(
    STAGE_LABEL_KEYS.map((key) => [key, t(`timeline.${key}`)]),
  );

  return (
    <>
      <PortalTopBar familyLabel={familyLabelFromCase(portalCase, t("familyDefault"))} />
      <PortalHero />
      <section className="portal-timeline-band" aria-label={t("timelineHeading")}>
        <FamilyTimeline stages={portalCase.timeline} labels={stageLabels} />
      </section>
      <main>
        <PortalModules data={portalCase} currentStageKey={currentStageKey} />
      </main>
      <PortalFooter />
    </>
  );
}