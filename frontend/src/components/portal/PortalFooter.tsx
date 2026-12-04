import { Logo } from "@/components/Logo";
import { IconHeadset, IconPhone, IconWhatsApp } from "@/components/portal/portal-icons";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/site";
import { getTranslations } from "next-intl/server";

export async function PortalFooter() {
  const t = await getTranslations("portal.footer");
  const siteFooter = await getTranslations("footer");
  const nav = await getTranslations("nav");

  const links = [
    { href: "/servicios" as const, label: nav("services") },
    { href: "/preguntas-frecuentes" as const, label: nav("faq") },
    { href: "/crematorios" as const, label: nav("crematoriums") },
    { href: "/contacto" as const, label: nav("contact") },
    { href: "/privacidad" as const, label: siteFooter("privacy") },
    { href: "/terminos" as const, label: siteFooter("terms") },
  ];

  return (
    <footer className="portal-footer bg-ink text-paper">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 md:grid-cols-4 md:px-6">
        <div className="flex gap-3">
          <span className="portal-footer-help-icon shrink-0">
            <IconHeadset className="h-5 w-5" />
          </span>
          <div>
            <p className="font-sans text-sm font-bold text-gold">{t("helpTitle")}</p>
            <p className="mt-2 font-sans text-sm leading-relaxed text-paper/88">{t("helpText")}</p>
          </div>
        </div>
        <div>
          <p className="flex items-center gap-2 font-sans text-sm font-bold text-gold">
            <IconPhone className="h-4 w-4" />
            {t("phoneTitle")}
          </p>
          <a href={site.phoneHref} className="mt-2 block font-sans text-lg font-bold text-paper">
            {site.phoneDisplay}
          </a>
          <p className="mt-1 font-sans text-xs text-paper/72">{t("phoneHours")}</p>
        </div>
        <div>
          <p className="flex items-center gap-2 font-sans text-sm font-bold text-gold">
            <IconWhatsApp className="h-4 w-4" />
            WhatsApp
          </p>
          <a
            href={site.whatsappHref}
            className="mt-2 block font-sans text-lg font-bold text-paper"
            target="_blank"
            rel="noopener noreferrer"
          >
            {site.whatsappDisplay}
          </a>
        </div>
        <div className="flex items-end justify-start md:justify-end">
          <Logo className="h-11 w-auto text-gold" />
        </div>
      </div>
      <div className="portal-footer-tier">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-8 px-4 py-8 md:flex-row md:items-start md:justify-between md:px-6">
          <div>
            <Link href="/" className="inline-flex items-center gap-2">
              <Logo className="h-7 w-auto text-gold" />
              <span className="font-display text-lg font-semibold tracking-wide text-paper">ETERNOVA</span>
            </Link>
            <p className="mt-3 max-w-sm font-display text-xl leading-snug text-paper/90">
              {siteFooter("tagline")}
            </p>
          </div>
          <nav aria-label={siteFooter("navLabel")} className="flex flex-col gap-1 md:items-end">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-1 py-1 font-sans text-sm text-paper/82 hover:text-paper"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mx-auto max-w-[1400px] border-t border-paper/10 px-4 py-4 font-sans text-xs text-paper/55 md:px-6">
          {siteFooter("copyright")}
        </p>
      </div>
    </footer>
  );
}