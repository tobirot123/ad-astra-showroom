import { NextResponse, type NextRequest } from "next/server"

/**
 * When Wayra has its own domain, that host's /admin is the Gewin panel.
 * The shared app host keeps the existing /admin. Set WAYRA_ADMIN_HOST to the
 * bare hostname (no port), for example wayra.example.com.
 */
export function middleware(request: NextRequest) {
  const expected = (process.env.WAYRA_ADMIN_HOST || "").trim().toLowerCase()
  if (!expected) return NextResponse.next()
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase()
  if (host !== expected) return NextResponse.next()
  const { pathname } = request.nextUrl
  if (pathname === "/admin" || pathname === "/admin/") {
    const url = request.nextUrl.clone()
    url.pathname = "/admin/gewin"
    return NextResponse.rewrite(url)
  }
  if (pathname === "/admin/login") {
    const url = request.nextUrl.clone()
    url.pathname = "/admin/gewin/login"
    return NextResponse.rewrite(url)
  }
  return NextResponse.next()
}

export const config = { matcher: ["/admin", "/admin/login"] }
