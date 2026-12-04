import { Logo } from "@/components/Logo";
import { getTranslations } from "next-intl/server";
import { site } from "@/lib/site";

export async function PortalFooter() {
  const t = await getTranslations("portal.footer");

  return (
    <footer className="portal-footer mt-10 bg-ink text-paper">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 md:grid-cols-4 md:px-6">
        <div>
          <p className="font-sans text-sm font-semibold text-gold">{t("helpTitle")}</p>
          <p className="mt-2 font-sans text-sm leading-relaxed text-paper/85">{t("helpText")}</p>
        </div>
        <div>
          <p className="font-sans text-sm font-semibold text-gold">{t("phoneTitle")}</p>
          <a href={site.phoneHref} className="mt-2 block font-sans text-lg font-semibold text-paper">
            {site.phoneDisplay}
          </a>
          <p className="mt-1 font-sans text-xs text-paper/70">{t("phoneHours")}</p>
        </div>
        <div>
          <p className="font-sans text-sm font-semibold text-gold">WhatsApp</p>
          <a
            href={site.whatsappHref}
            className="mt-2 block font-sans text-lg font-semibold text-paper"
            target="_blank"
            rel="noopener noreferrer"
          >
            {site.whatsappDisplay}
          </a>
        </div>
        <div className="flex items-end justify-start md:justify-end">
          <Logo className="h-10 w-auto text-gold" />
        </div>
      </div>
    </footer>
  );
}