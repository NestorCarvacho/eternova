"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import {
  createAuthorizedPerson,
  deleteAuthorizedPerson,
  loginPortal,
  markShopVisited,
  staffApproveDocuments,
  staffLockDelivery,
  staffSetCremation,
  staffUploadDocument,
  updateDelivery,
  uploadPortalDocument,
} from "@/lib/portal-api";
import { clearPortalToken, getPortalToken, setPortalToken } from "@/lib/portal-session";

export type PortalActionState = {
  ok: boolean;
  message?: string;
  role?: "client" | "staff" | "admin";
};

export async function portalLogin(
  _prev: PortalActionState,
  formData: FormData,
): Promise<PortalActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const locale = await getLocale();

  const result = await loginPortal(email, password);
  if (!result) {
    return { ok: false, message: "invalid_credentials" };
  }

  await setPortalToken(result.access_token);
  revalidatePath("/portal", "layout");
  const role =
    result.role === "staff" || result.role === "admin" ? result.role : "client";
  return { ok: true, role };
}

export async function portalLogout() {
  const locale = await getLocale();
  await clearPortalToken();
  redirect({ href: "/portal/ingreso", locale });
}

export async function uploadDocumentAction(kind: string, formData: FormData): Promise<PortalActionState> {
  const token = await getPortalToken();
  if (!token) return { ok: false, message: "auth" };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "file" };
  }
  try {
    await uploadPortalDocument(token, kind, file);
    return { ok: true };
  } catch {
    return { ok: false, message: "upload" };
  }
}

export async function savePersonAction(formData: FormData): Promise<PortalActionState> {
  const token = await getPortalToken();
  if (!token) return { ok: false, message: "auth" };
  try {
    await createAuthorizedPerson(token, {
      name: String(formData.get("name") ?? ""),
      relationship_label: String(formData.get("relationship") ?? ""),
      phone: String(formData.get("phone") ?? ""),
    });
    return { ok: true };
  } catch {
    return { ok: false, message: "person" };
  }
}

export async function removePersonAction(personId: string): Promise<PortalActionState> {
  const token = await getPortalToken();
  if (!token) return { ok: false, message: "auth" };
  try {
    await deleteAuthorizedPerson(token, personId);
    return { ok: true };
  } catch {
    return { ok: false, message: "person" };
  }
}

export async function saveDeliveryAction(formData: FormData): Promise<PortalActionState> {
  const token = await getPortalToken();
  if (!token) return { ok: false, message: "auth" };
  const mode = String(formData.get("mode") ?? "") as "pickup" | "delivery";
  const address = String(formData.get("address") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  if (!date || !time) return { ok: false, message: "datetime" };
  const scheduled_at = new Date(`${date}T${time}:00`).toISOString();
  try {
    await updateDelivery(token, {
      mode,
      address: mode === "delivery" ? address : undefined,
      scheduled_at,
    });
    return { ok: true };
  } catch {
    return { ok: false, message: "delivery" };
  }
}

export async function visitShopAction(): Promise<void> {
  const token = await getPortalToken();
  if (!token) return;
  await markShopVisited(token);
}

export async function staffApproveAction(caseId: string) {
  const token = await getPortalToken();
  if (!token) return;
  await staffApproveDocuments(token, caseId, true);
}

export async function staffCremationAction(caseId: string, formData: FormData) {
  const token = await getPortalToken();
  if (!token) return;
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  if (!date || !time) return;
  await staffSetCremation(token, caseId, new Date(`${date}T${time}:00`).toISOString(), true);
}

export async function staffLockAction(caseId: string) {
  const token = await getPortalToken();
  if (!token) return;
  await staffLockDelivery(token, caseId);
}

export async function staffUploadAction(caseId: string, kind: string, formData: FormData) {
  const token = await getPortalToken();
  if (!token) return;
  const file = formData.get("file");
  if (!(file instanceof File)) return;
  await staffUploadDocument(token, caseId, kind, file);
}