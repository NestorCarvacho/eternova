import { NextRequest, NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import { isLocale } from "@/lib/locales";

const LOCALE_HEADER = "x-next-intl-locale";

function prefixed(pathname: string, locale: string) {
  return pathname === `/${locale}` || pathname.startsWith(`/${locale}/`);
}

function secureRedirect(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") return null;
  const host = request.nextUrl.hostname;
  if (host === "localhost" || host === "127.0.0.1") return null;
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded !== "http") return null;
  const url = request.nextUrl.clone();
  url.protocol = "https:";
  return NextResponse.redirect(url, 308);
}

const PORTAL_COOKIE = "eternova_portal_token";

function portalPathname(pathname: string) {
  return pathname.replace(/^\/es(?=\/|$)/, "") || "/";
}

function isPortalRoute(pathname: string) {
  const path = portalPathname(pathname);
  return path === "/portal" || path.startsWith("/portal/");
}

function portalAuthRedirect(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const path = portalPathname(pathname);
  const isPortal = isPortalRoute(pathname);
  const isLogin = path === "/portal/ingreso" || path.startsWith("/portal/ingreso/");
  if (!isPortal || isLogin) return null;
  if (!request.cookies.get(PORTAL_COOKIE)?.value) {
    const url = request.nextUrl.clone();
    url.pathname = "/portal/ingreso";
    return NextResponse.redirect(url);
  }
  return null;
}

function portalRequestHeaders(request: NextRequest, base?: Headers) {
  const headers = new Headers(base ?? request.headers);
  if (isPortalRoute(request.nextUrl.pathname)) {
    headers.set("x-eternova-shell", "portal");
  }
  return headers;
}

function continuePortal(request: NextRequest, init?: { request?: { headers?: Headers } }) {
  const headers = portalRequestHeaders(request, init?.request?.headers);
  return NextResponse.next({ ...init, request: { headers } });
}

export default function middleware(request: NextRequest) {
  const forced = secureRedirect(request);
  if (forced) return forced;

  const portalGuard = portalAuthRedirect(request);
  if (portalGuard) return portalGuard;

  const marked = request.headers.get(LOCALE_HEADER);
  if (marked && isLocale(marked)) {
    return continuePortal(request);
  }

  const { pathname } = request.nextUrl;
  const foreign = routing.locales.find(
    (locale) => locale !== routing.defaultLocale && prefixed(pathname, locale),
  );

  if (foreign) {
    const headers = new Headers(request.headers);
    headers.set(LOCALE_HEADER, foreign);
    return continuePortal(request, { request: { headers } });
  }

  if (prefixed(pathname, routing.defaultLocale)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/es(?=\/|$)/, "") || "/";
    return NextResponse.redirect(url);
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/es" : `/es${pathname}`;
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, routing.defaultLocale);
  return NextResponse.rewrite(url, {
    request: { headers: portalRequestHeaders(request, headers) },
  });
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
