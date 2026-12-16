import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { GEWIN_COOKIE } from "@/lib/gewin/auth"

export const dynamic = "force-dynamic"

export async function POST() {
  const jar = await cookies()
  jar.set(GEWIN_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 })
  return NextResponse.json({ ok: true })
}
