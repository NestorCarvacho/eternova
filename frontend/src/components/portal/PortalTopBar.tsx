import { Logo } from "@/components/Logo";
import { PortalLogoutButton } from "@/components/portal/PortalLogoutButton";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";

export async function PortalTopBar({ familyLabel }: { familyLabel?: string }) {
  const t = await getTranslations("portal");

  return (
    <header className="portal-topbar bg-ink text-paper">
      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:px-6">
        <Link href="/" className="inline-flex items-center gap-2 text-gold">
          <Logo className="h-8 w-auto" />
          <span className="font-display text-xl font-semibold tracking-wide text-paper">ETERNOVA</span>
        </Link>
        <p className="hidden text-center font-sans text-sm text-paper/90 md:block">{t("tagline")}</p>
        <div className="ml-auto flex items-center gap-3 md:justify-self-end">
          {familyLabel ? (
            <span className="hidden rounded-md border border-paper/20 bg-ink-soft px-3 py-1.5 font-sans text-sm text-paper sm:inline">
              {familyLabel}
            </span>
          ) : null}
          <PortalLogoutButton variant="topbar" />
        </div>
      </div>
    </header>
  );
}