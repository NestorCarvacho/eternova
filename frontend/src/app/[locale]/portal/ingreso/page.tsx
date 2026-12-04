import { PortalLoginForm } from "@/components/portal/PortalLoginForm";
import { redirect } from "@/i18n/navigation";
import { getPortalToken } from "@/lib/portal-session";
import { fetchPortalCase, fetchStaffCases } from "@/lib/portal-api";
import { getLocale, getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations("portal.login");
  return { title: t("title") };
}

export default async function PortalLoginPage() {
  const locale = await getLocale();
  const token = await getPortalToken();
  if (token) {
    try {
      const caseData = await fetchPortalCase(token);
      if (caseData) redirect({ href: "/portal", locale });
    } catch {
      /* not a client or no case */
    }
    try {
      await fetchStaffCases(token);
      redirect({ href: "/portal/staff", locale });
    } catch {
      /* stay on login */
    }
  }

  const t = await getTranslations("portal.login");

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-16">
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-paper p-8 shadow-sm">
        <h1 className="font-display text-3xl font-semibold text-ink">{t("title")}</h1>
        <p className="mt-3 font-sans text-lg text-muted">{t("subtitle")}</p>
        <div className="mt-8">
          <PortalLoginForm />
        </div>
      </div>
    </main>
  );
}