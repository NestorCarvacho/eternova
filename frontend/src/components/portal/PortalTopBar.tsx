import { Logo } from "@/components/Logo";
import { PortalUserBar } from "@/components/portal/PortalUserBar";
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
        <div className="ml-auto md:justify-self-end">
          <PortalUserBar familyLabel={familyLabel} />
        </div>
      </div>
    </header>
  );
}