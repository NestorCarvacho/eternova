"use client";

import { portalLogout } from "@/actions/portal";
import { usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

export function PortalLogoutButton() {
  const t = useTranslations("portal");
  const pathname = usePathname();
  const [pending, start] = useTransition();

  if (pathname.endsWith("/portal/ingreso")) {
    return null;
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => portalLogout())}
      className="rounded-full border border-line px-4 py-2 font-sans text-sm font-semibold text-ink"
    >
      {t("logout")}
    </button>
  );
}