import { NextResponse } from "next/server"
import { GEWIN_EMAIL, GEWIN_NAME, gewinLoggedIn } from "@/lib/gewin/auth"
import { loadGewin } from "@/lib/gewin/data"

export const dynamic = "force-dynamic"

export async function GET() {
  if (!(await gewinLoggedIn())) return NextResponse.json({ error: "Tenés que ingresar." }, { status: 401 })
  const data = await loadGewin()
  if (!data) return NextResponse.json({ error: "No está el proyecto Wayra." }, { status: 404 })
  return NextResponse.json({
    user: { nombre: GEWIN_NAME, email: GEWIN_EMAIL, rol: "Cliente" },
    ...data,
  })
}
