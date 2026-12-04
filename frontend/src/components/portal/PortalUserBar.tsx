"use client";

import { portalLogout } from "@/actions/portal";
import { IconChevronDown, IconLogout } from "@/components/portal/portal-icons";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

export function PortalUserBar({ familyLabel }: { familyLabel?: string }) {
  const t = useTranslations("portal");
  const [pending, start] = useTransition();

  return (
    <div className="flex items-center gap-2">
      {familyLabel ? (
        <div className="hidden items-center gap-1.5 rounded-md border border-paper/25 bg-ink-soft/80 px-3 py-1.5 font-sans text-sm text-paper sm:inline-flex">
          <span>{familyLabel}</span>
          <IconChevronDown className="h-4 w-4 text-paper/70" />
        </div>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => portalLogout())}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-paper/25 text-paper hover:bg-paper/10"
        title={t("logout")}
        aria-label={t("logout")}
      >
        <IconLogout className="h-5 w-5" />
      </button>
    </div>
  );
}