import { PortalLoginForm } from "@/components/portal/PortalLoginForm";
import { PortalTopBar } from "@/components/portal/PortalTopBar";
import { redirect } from "@/i18n/navigation";
import { fetchPortalCase, fetchStaffCases } from "@/lib/portal-api";
import { getPortalToken } from "@/lib/portal-session";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";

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
      /* not a client */
    }
    try {
      await fetchStaffCases(token);
      redirect({ href: "/portal/staff", locale });
    } catch {
      /* stay */
    }
  }

  const t = await getTranslations("portal.login");

  return (
    <>
      <PortalTopBar />
      <section className="relative min-h-[140px] overflow-hidden md:min-h-[180px]">
        <Image src="/images/hero.jpg" alt="" fill className="object-cover" priority sizes="100vw" />
        <div className="absolute inset-0 bg-ink/70" />
      </section>
      <main className="mx-auto max-w-lg px-4 py-10 md:py-14">
        <div className="rounded-lg border border-line bg-paper p-8 shadow-lg">
          <h1 className="font-display text-3xl font-semibold text-ink">{t("title")}</h1>
          <p className="mt-3 font-sans text-base text-muted">{t("subtitle")}</p>
          <div className="mt-8">
            <PortalLoginForm />
          </div>
        </div>
      </main>
    </>
  );
}