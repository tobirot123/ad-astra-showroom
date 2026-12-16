import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { NextResponse } from "next/server"
import { withDb } from "@/lib/repo"
import { wayraUnitsById } from "@/lib/wayra/units"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

type Lead = {
  id: string
  project: string
  unitId: string
  name: string
  phone: string
  email: string
  createdAt: string
}

const filePath = path.join(process.cwd(), "data", "leads.json")

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return ""
  return value.trim().slice(0, max)
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: "No pudimos leer el mensaje." }, { status: 400 })
  }
  const data = (body ?? {}) as Record<string, unknown>
  const project = clean(data.project, 40)
  const unitId = clean(data.unitId, 12).toUpperCase()
  const name = clean(data.name, 80)
  const phone = clean(data.phone, 40)
  const email = clean(data.email, 120)

  if (project !== "wayra") {
    return NextResponse.json({ ok: false, error: "Proyecto desconocido." }, { status: 400 })
  }
  const general = unitId === "GENERAL"
  if (!general && !wayraUnitsById[unitId]) {
    return NextResponse.json({ ok: false, error: "Esa unidad no está en el listado." }, { status: 400 })
  }
  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: "Ingresá tu nombre." }, { status: 400 })
  }
  const digits = phone.replace(/\D/g, "")
  if (digits.length < 8 || digits.length > 15) {
    return NextResponse.json({ ok: false, error: "Ingresá un teléfono." }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Ingresá un email válido." }, { status: 400 })
  }

  const lead: Lead = {
    id: crypto.randomUUID(),
    project,
    unitId,
    name,
    phone,
    email,
    createdAt: new Date().toISOString(),
  }

  let stored = false
  try {
    await withDb((db) => {
      const project = db.projects.find((item) => item.slug === "wayra")
      if (!project) return
      const unit = general ? null : db.units.find((item) => item.project_id === project.id && item.codigo === unitId)
      db.leads.push({
        id: lead.id,
        project_id: project.id,
        unit_id: unit?.id ?? null,
        nombre: name,
        email,
        telefono: phone,
        mensaje: null,
        canal: "form",
        estado: "nuevo",
        assigned_to: null,
        utm: {},
        fuente: "showroom",
        session_id: null,
        visitor_id: null,
        created_at: lead.createdAt,
        updated_at: lead.createdAt,
      })
      stored = true
    })
  } catch {
    stored = false
  }

  try {
    await mkdir(path.dirname(filePath), { recursive: true })
    let current: Lead[] = []
    try {
      current = JSON.parse(await readFile(filePath, "utf8")) as Lead[]
      if (!Array.isArray(current)) current = []
    } catch {
      current = []
    }
    current.push(lead)
    await writeFile(filePath, JSON.stringify(current, null, 2))
    stored = true
  } catch {
    // On Vercel the app directory is read-only. The database copy above is the durable path.
  }

  if (!stored) {
    return NextResponse.json(
      { ok: false, error: "No pudimos guardar el contacto. Probá de nuevo o escribinos por WhatsApp." },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true })
}
