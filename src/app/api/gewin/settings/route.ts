import { NextResponse } from "next/server"
import { gewinLoggedIn } from "@/lib/gewin/auth"
import { patchGewinSettings } from "@/lib/gewin/data"

export const dynamic = "force-dynamic"

export async function PATCH(request: Request) {
  if (!(await gewinLoggedIn())) return NextResponse.json({ error: "Tenés que ingresar." }, { status: 401 })
  const body = (await request.json().catch(() => null)) as { showPrices?: boolean; showAvailability?: boolean } | null
  const ok = await patchGewinSettings({
    showPrices: typeof body?.showPrices === "boolean" ? body.showPrices : undefined,
    showAvailability: typeof body?.showAvailability === "boolean" ? body.showAvailability : undefined,
  })
  if (!ok) return NextResponse.json({ error: "No está el proyecto Wayra." }, { status: 404 })
  return NextResponse.json({ ok: true })
}
