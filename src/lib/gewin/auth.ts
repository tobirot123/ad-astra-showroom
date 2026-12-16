import { createHmac, timingSafeEqual } from "crypto"
import { cookies } from "next/headers"
import { seedId } from "@/lib/domain/ids"
import { verifyDemoPassword } from "@/lib/demo/passwords"

export const GEWIN_EMAIL = "panel@gewinrealestate.com"
export const GEWIN_NAME = "Gewin"
export const GEWIN_USER_ID = seedId(9000)
export const GEWIN_MEMBERSHIP_ID = seedId(9010)
export const GEWIN_COOKIE = "gewin_session"

/** scrypt hash. The plaintext lives only in the private credentials file. */
export const GEWIN_PASSWORD_HASH = "9f288cbe51a91a5cab480208df138afad51b00005cbbe9f4942d6b58dc215a32"

function secret() {
  return `${process.env.DEMO_AUTH_SECRET || "dev-only-adastra-secret"}:gewin`
}

export function signGewinSession(): string {
  const exp = Date.now() + 30 * 24 * 3600 * 1000
  const payload = Buffer.from(JSON.stringify({ uid: GEWIN_USER_ID, scope: "gewin", exp })).toString("base64url")
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url")
  return `${payload}.${sig}`
}

export function readGewinToken(token: string | undefined): boolean {
  if (!token) return false
  const [payload, sig] = token.split(".")
  if (!payload || !sig) return false
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url")
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid?: string; scope?: string; exp?: number }
    return data.uid === GEWIN_USER_ID && data.scope === "gewin" && typeof data.exp === "number" && data.exp >= Date.now()
  } catch {
    return false
  }
}

export function gewinPasswordOk(email: string, password: string) {
  if (email.trim().toLowerCase() !== GEWIN_EMAIL) return false
  return verifyDemoPassword(password, GEWIN_PASSWORD_HASH)
}

export async function gewinLoggedIn() {
  const jar = await cookies()
  return readGewinToken(jar.get(GEWIN_COOKIE)?.value)
}
