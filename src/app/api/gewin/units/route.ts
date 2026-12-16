import { NextResponse } from "next/server"
import { gewinLoggedIn } from "@/lib/gewin/auth"
import { patchGewinUnit, type UnitPatch } from "@/lib/gewin/data"
import type { UnitStatus } from "@/lib/domain/types"

export const dynamic = "force-dynamic"

const STATUSES = new Set(["disponible", "reservada", "vendida", "bloqueada"])

export async function PATCH(request: Request) {
  if (!(await gewinLoggedIn())) return NextResponse.json({ error: "Tenés que ingresar." }, { status: 401 })
  const body = (await request.json().catch(() => null)) as {
    codigo?: string
    estado?: string
    precio?: number | null
    mostrarPrecio?: boolean
    operacion?: string
    notas?: string
  } | null
  const codigo = body?.codigo?.trim()
  if (!codigo) return NextResponse.json({ error: "Falta la unidad." }, { status: 400 })
  const patch: UnitPatch = {}
  if (body?.estado != null) {
    if (!STATUSES.has(body.estado)) return NextResponse.json({ error: "Esa disponibilidad no existe." }, { status: 400 })
    patch.estado = body.estado as UnitStatus
  }
  if (body && "precio" in body) {
    if (body.precio == null || body.precio === ("" as unknown)) patch.precio = null
    else if (typeof body.precio !== "number" || !Number.isFinite(body.precio) || body.precio < 0) {
      return NextResponse.json({ error: "El precio tiene que ser un número." }, { status: 400 })
    } else patch.precio = body.precio
  }
  if (typeof body?.mostrarPrecio === "boolean") patch.mostrarPrecio = body.mostrarPrecio
  if (body?.operacion === "venta" || body?.operacion === "alquiler") patch.operacion = body.operacion
  if (typeof body?.notas === "string") patch.notas = body.notas.slice(0, 2000)
  const ok = await patchGewinUnit(codigo, patch)
  if (!ok) return NextResponse.json({ error: "Esa unidad no es de Wayra." }, { status: 404 })
  return NextResponse.json({ ok: true })
}
