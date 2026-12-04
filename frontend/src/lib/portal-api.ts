import { resolveBackendUrl } from "@/lib/backend-url";
import type { PortalCase, StaffCaseSummary } from "@/lib/portal-types";

async function portalFetch(
  path: string,
  token: string | undefined,
  init?: RequestInit,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (init?.body && !(init.body instanceof FormData)) {
    headers.set("content-type", "application/json");
  }
  return fetch(`${resolveBackendUrl()}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}

export async function loginPortal(email: string, password: string) {
  const response = await portalFetch("/api/portal/auth/login", undefined, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) return null;
  return (await response.json()) as { access_token: string; role: string; email: string };
}

export async function fetchPortalCase(token: string): Promise<PortalCase | null> {
  const response = await portalFetch("/api/portal/case", token);
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("case_fetch_failed");
  return (await response.json()) as PortalCase;
}

export async function markShopVisited(token: string): Promise<PortalCase> {
  const response = await portalFetch("/api/portal/urn/visited", token, { method: "POST" });
  if (!response.ok) throw new Error("urn_failed");
  return (await response.json()) as PortalCase;
}

export async function uploadPortalDocument(
  token: string,
  kind: string,
  file: File,
): Promise<void> {
  const body = new FormData();
  body.set("file", file);
  const response = await portalFetch(`/api/portal/documents/${kind}`, token, {
    method: "POST",
    body,
  });
  if (!response.ok) throw new Error("upload_failed");
}

export async function updateDelivery(
  token: string,
  payload: { mode: "pickup" | "delivery"; address?: string; scheduled_at: string },
): Promise<PortalCase> {
  const response = await portalFetch("/api/portal/delivery", token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("delivery_failed");
  return (await response.json()) as PortalCase;
}

export async function createAuthorizedPerson(
  token: string,
  payload: { name: string; relationship_label: string; phone: string },
) {
  const response = await portalFetch("/api/portal/persons", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("person_failed");
  return response.json();
}

export async function deleteAuthorizedPerson(token: string, personId: string) {
  const response = await portalFetch(`/api/portal/persons/${personId}`, token, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("person_failed");
}

export async function fetchStaffCases(token: string): Promise<StaffCaseSummary[]> {
  const response = await portalFetch("/api/portal/staff/cases", token);
  if (!response.ok) throw new Error("staff_failed");
  return (await response.json()) as StaffCaseSummary[];
}

export async function staffApproveDocuments(token: string, caseId: string, approved: boolean) {
  await portalFetch(`/api/portal/staff/cases/${caseId}/documents-approval`, token, {
    method: "POST",
    body: JSON.stringify({ approved }),
  });
}

export async function staffSetCremation(
  token: string,
  caseId: string,
  scheduled_at: string,
  publish: boolean,
) {
  await portalFetch(`/api/portal/staff/cases/${caseId}/cremation`, token, {
    method: "POST",
    body: JSON.stringify({ scheduled_at, publish }),
  });
}

export async function staffLockDelivery(token: string, caseId: string) {
  await portalFetch(`/api/portal/staff/cases/${caseId}/delivery-lock`, token, {
    method: "POST",
    body: JSON.stringify({ lock: true }),
  });
}

export async function staffUploadDocument(token: string, caseId: string, kind: string, file: File) {
  const body = new FormData();
  body.set("file", file);
  const response = await portalFetch(`/api/portal/documents/staff/${caseId}/${kind}`, token, {
    method: "POST",
    body,
  });
  if (!response.ok) throw new Error("staff_upload_failed");
}