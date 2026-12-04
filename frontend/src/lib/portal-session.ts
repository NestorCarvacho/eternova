import { cookies } from "next/headers";

export const PORTAL_COOKIE = "eternova_portal_token";

export async function getPortalToken(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(PORTAL_COOKIE)?.value;
}

export async function setPortalToken(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(PORTAL_COOKIE, token, {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production" &&
      !process.env.NEXT_PUBLIC_SITE_URL?.includes("127.0.0.1") &&
      !process.env.NEXT_PUBLIC_SITE_URL?.includes("localhost"),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearPortalToken(): Promise<void> {
  const jar = await cookies();
  jar.delete(PORTAL_COOKIE);
}