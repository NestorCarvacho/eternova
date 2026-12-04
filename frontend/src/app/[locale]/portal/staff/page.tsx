import { PortalFooter } from "@/components/portal/PortalFooter";
import { PortalTopBar } from "@/components/portal/PortalTopBar";
import { StaffPanel } from "@/components/portal/StaffPanel";
import { redirect } from "@/i18n/navigation";
import { fetchStaffCases } from "@/lib/portal-api";
import { getPortalToken } from "@/lib/portal-session";
import { getLocale, getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

export default async function PortalStaffPage() {
  const locale = await getLocale();
  const token = await getPortalToken();
  if (!token) {
    redirect({ href: "/portal/ingreso", locale });
  }
  const sessionToken = token as string;

  let cases;
  try {
    cases = await fetchStaffCases(sessionToken);
  } catch {
    redirect({ href: "/portal/ingreso", locale });
  }

  const t = await getTranslations("portal.staff");

  return (
    <>
      <PortalTopBar familyLabel="CRM Eternova" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="font-sans text-lg text-muted">{t("subtitle")}</p>
      <StaffPanel cases={cases ?? []} />
    </main>
      <PortalFooter />
    </>
  );
}