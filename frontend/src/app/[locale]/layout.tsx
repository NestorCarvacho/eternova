import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Analytics } from "@/components/Analytics";
import { CookieNotice } from "@/components/CookieNotice";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { routing } from "@/i18n/routing";
import { metadataBase } from "@/lib/seo";
import "../globals.css";

export const viewport: Viewport = {
  themeColor: "#07182b",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const googleVerification = process.env.GOOGLE_SITE_VERIFICATION;
  return {
    metadataBase: metadataBase(),
    title: { default: t("homeTitle"), template: `%s · ${t("siteName")}` },
    description: t("description"),
    ...(googleVerification
      ? { verification: { google: googleVerification } }
      : {}),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("nav");
  const messages = await getMessages();
  const shell = (await headers()).get("x-eternova-shell");
  const isPortalShell = shell === "portal";

  return (
    <html lang={locale}>
      <body
        className={`font-sans text-ink antialiased ${isPortalShell ? "bg-[#e8ecf0]" : "bg-cream"}`}
      >
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-paper focus:px-4 focus:py-2 focus:text-ink"
        >
          {t("skip")}
        </a>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {isPortalShell ? null : <Header />}
          <main id="contenido">{children}</main>
          {isPortalShell ? null : <Footer />}
          {isPortalShell ? null : <WhatsAppFloat />}
          <CookieNotice />
          <Analytics />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
