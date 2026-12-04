import { getTranslations } from "next-intl/server";
import Image from "next/image";

export async function PortalHero() {
  const t = await getTranslations("portal");

  return (
    <section className="portal-hero relative min-h-[200px] overflow-hidden md:min-h-[260px]">
      <Image
        src="/images/hero.jpg"
        alt=""
        fill
        priority
        className="object-cover object-center"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/55 to-ink/25" />
      <div className="relative mx-auto flex max-w-[1400px] flex-col justify-center px-4 py-10 md:px-6 md:py-14">
        <h1 className="portal-hero-title max-w-2xl font-display text-3xl font-semibold leading-tight text-paper md:text-4xl">
          {t("welcomeTitle")}
        </h1>
        <p className="mt-3 max-w-2xl font-sans text-base leading-relaxed text-paper/90 md:text-lg">
          {t("welcomeSubtitle")}
        </p>
      </div>
    </section>
  );
}