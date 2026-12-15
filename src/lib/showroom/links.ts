/** Production showroom. Preview hosts and localhost never go into a QR. */
const PRODUCTION_ORIGIN = "https://ad-astra-showroom.vercel.app"

export function siteOrigin() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (!raw) return PRODUCTION_ORIGIN
  try {
    const url = new URL(raw)
    const host = url.hostname
    if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") return PRODUCTION_ORIGIN
    if (host.endsWith(".vercel.app") && host !== "ad-astra-showroom.vercel.app") return PRODUCTION_ORIGIN
    return url.origin
  } catch {
    return PRODUCTION_ORIGIN
  }
}

/** Turn a path or any absolute URL into the public link for that same screen. */
export function publicUrl(href: string) {
  const origin = siteOrigin()
  try {
    const url = new URL(href, origin)
    return origin + url.pathname + url.search + url.hash
  } catch {
    const path = href.startsWith("/") ? href : `/${href}`
    return origin + path
  }
}
