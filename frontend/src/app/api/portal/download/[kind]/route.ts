import { resolveBackendUrl } from "@/lib/backend-url";
import { PORTAL_COOKIE } from "@/lib/portal-session";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

type Params = { params: Promise<{ kind: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { kind } = await params;
  const token = (await cookies()).get(PORTAL_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ detail: "auth_required" }, { status: 401 });
  }

  const upstream = await fetch(`${resolveBackendUrl()}/api/portal/documents/${kind}/download`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!upstream.ok) {
    return NextResponse.json({ detail: "not_available" }, { status: upstream.status });
  }

  const buffer = await upstream.arrayBuffer();
  const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
  const disposition = upstream.headers.get("content-disposition");
  const headers = new Headers({ "content-type": contentType });
  if (disposition) headers.set("content-disposition", disposition);

  return new NextResponse(buffer, { status: 200, headers });
}