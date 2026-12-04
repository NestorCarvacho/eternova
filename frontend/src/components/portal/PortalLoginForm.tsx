"use client";

import { portalLogin, type PortalActionState } from "@/actions/portal";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

const initial: PortalActionState = { ok: true };

export function PortalLoginForm() {
  const t = useTranslations("portal.login");
  const [state, formAction, pending] = useActionState(portalLogin, initial);

  return (
    <form action={formAction} className="mx-auto flex w-full max-w-md flex-col gap-4">
      <label className="flex flex-col gap-2 font-sans text-base text-ink">
        <span>{t("email")}</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="rounded-xl border border-line bg-paper px-4 py-3 text-lg"
        />
      </label>
      <label className="flex flex-col gap-2 font-sans text-base text-ink">
        <span>{t("password")}</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="rounded-xl border border-line bg-paper px-4 py-3 text-lg"
        />
      </label>
      {!state.ok && state.message ? (
        <p className="rounded-xl bg-danger/10 px-4 py-3 font-sans text-base text-danger" role="alert">
          {t(`errors.${state.message}` as "errors.invalid_credentials")}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="motion-press rounded-full bg-ink px-6 py-4 font-sans text-lg font-semibold text-cream"
      >
        {pending ? t("submitting") : t("submit")}
      </button>
      <p className="font-sans text-sm text-muted">{t("demoHint")}</p>
    </form>
  );
}