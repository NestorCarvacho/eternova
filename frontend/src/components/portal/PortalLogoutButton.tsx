"use client";

import { portalLogout } from "@/actions/portal";
import { usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

export function PortalLogoutButton({ variant = "default" }: { variant?: "default" | "topbar" }) {
  const t = useTranslations("portal");
  const pathname = usePathname();
  const [pending, start] = useTransition();

  if (pathname.endsWith("/portal/ingreso")) {
    return null;
  }

  const classes =
    variant === "topbar"
      ? "inline-flex items-center gap-2 rounded-md border border-paper/25 px-3 py-1.5 font-sans text-sm text-paper hover:bg-paper/10"
      : "rounded-full border border-line px-4 py-2 font-sans text-sm font-semibold text-ink";

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => portalLogout())}
      className={classes}
      title={t("logout")}
    >
      {variant === "topbar" ? t("logoutShort") : t("logout")}
    </button>
  );
}