"use client";

import {
  staffApproveAction,
  staffCremationAction,
  staffLockAction,
  staffUploadAction,
} from "@/actions/portal";
import type { StaffCaseSummary } from "@/lib/portal-types";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

const STAFF_DOC_KINDS = [
  { kind: "contract_signed", label: "Contrato firmado" },
  { kind: "burial_permit", label: "Permiso sepultar/cremar" },
  { kind: "cremation_cert", label: "Certificado cremación" },
] as const;

export function StaffPanel({ cases }: { cases: StaffCaseSummary[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <ul className="space-y-6">
      {cases.map((item) => (
        <li key={item.case_id} className="rounded-3xl border border-line bg-paper p-6">
          <h2 className="font-display text-2xl text-ink">{item.client_email}</h2>
          <p className="mt-1 font-sans text-base text-muted">
            {item.deceased_name ?? "Sin nombre"} · Etapa: {item.current_stage_key}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={pending || item.documents_approved}
              className="rounded-full bg-ink px-5 py-2 font-sans text-sm font-semibold text-cream disabled:opacity-50"
              onClick={() =>
                start(async () => {
                  await staffApproveAction(item.case_id);
                  router.refresh();
                })
              }
            >
              Autorizar documentos
            </button>
            <button
              type="button"
              disabled={pending}
              className="rounded-full border-2 border-ink px-5 py-2 font-sans text-sm font-semibold text-ink"
              onClick={() =>
                start(async () => {
                  await staffLockAction(item.case_id);
                  router.refresh();
                })
              }
            >
              Bloquear entrega
            </button>
          </div>
          <form
            className="mt-4 flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const fd = new FormData(event.currentTarget);
              start(async () => {
                await staffCremationAction(item.case_id, fd);
                router.refresh();
              });
            }}
          >
            <input name="date" type="date" required className="rounded-xl border border-line px-3 py-2" />
            <input name="time" type="time" required className="rounded-xl border border-line px-3 py-2" />
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-gold px-5 py-2 font-sans text-sm font-semibold text-ink"
            >
              Publicar fecha cremación
            </button>
          </form>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {STAFF_DOC_KINDS.map(({ kind, label }) => (
              <form
                key={kind}
                className="rounded-2xl border border-line bg-white p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  const fd = new FormData(event.currentTarget);
                  start(async () => {
                    await staffUploadAction(item.case_id, kind, fd);
                    router.refresh();
                    event.currentTarget.reset();
                  });
                }}
              >
                <p className="font-sans text-sm font-semibold text-ink">{label}</p>
                <input name="file" type="file" accept="application/pdf,image/jpeg" required className="mt-2 w-full text-sm" />
                <button
                  type="submit"
                  disabled={pending}
                  className="mt-3 w-full rounded-full bg-ink px-4 py-2 font-sans text-sm text-cream"
                >
                  Subir PDF
                </button>
              </form>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}