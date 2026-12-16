import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { GEWIN_COOKIE, gewinPasswordOk, signGewinSession } from "@/lib/gewin/auth"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null
  const email = body?.email ?? ""
  const password = body?.password ?? ""
  if (!email.trim() || !password) {
    return NextResponse.json({ error: "Completá el usuario y la contraseña." }, { status: 400 })
  }
  if (!gewinPasswordOk(email, password)) {
    return NextResponse.json({ error: "Usuario o contraseña incorrectos." }, { status: 401 })
  }
  const jar = await cookies()
  jar.set(GEWIN_COOKIE, signGewinSession(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })
  return NextResponse.json({ ok: true })
}
