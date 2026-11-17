import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Solo comprueba que haya cookie de sesión (el middleware corre en edge, sin acceso a Postgres).
// La validación real de la sesión se hace en el servidor (lib/auth.ts) en cada página/acción.
const PUBLIC_PREFIXES = ["/login", "/auth", "/api/auth", "/api/avatars", "/_next", "/favicon", "/api/public", "/logo", "/img"]
const PUBLIC_EXACT = ["/", "/hooks", "/api/soundcloud/thumbnail"]

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const isPublic = PUBLIC_PREFIXES.some((p) => pathname.startsWith(p)) || PUBLIC_EXACT.includes(pathname)

  if (!isPublic && !req.cookies.get("rv_session")) {
    const redirectUrl = new URL("/login", req.url)
    redirectUrl.searchParams.set("redirectedFrom", pathname)
    return NextResponse.redirect(redirectUrl)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
}
