import { Logo } from "@/components/Logo";
import { PortalLogoutButton } from "@/components/portal/PortalLogoutButton";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("portal");

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <Link href="/" className="inline-flex items-center gap-3">
            <Logo className="h-9 w-auto text-ink" />
            <span className="font-display text-xl font-semibold text-ink">{t("brand")}</span>
          </Link>
          <PortalLogoutButton />
        </div>
      </header>
      {children}
    </div>
  );
}