import { readFile } from "fs/promises"
import path from "path"
import { withDb } from "@/lib/repo"
import { ephemeralStore } from "@/lib/demo/store"
import { GEWIN_USER_ID } from "@/lib/gewin/auth"
import type { Database, Unit, UnitStatus } from "@/lib/domain/types"
import { wayraUnitsById } from "@/lib/wayra/units"

export const GEWIN_STATUSES: { id: UnitStatus; label: string; tone: string }[] = [
  { id: "disponible", label: "Disponible", tone: "green" },
  { id: "reservada", label: "Reservado", tone: "amber" },
  { id: "vendida", label: "Vendido", tone: "red" },
  { id: "bloqueada", label: "No disponible", tone: "gray" },
]

const STATUS_BY_LABEL: Record<string, UnitStatus> = {}
for (const row of GEWIN_STATUSES) {
  STATUS_BY_LABEL[row.label.toLowerCase()] = row.id
  STATUS_BY_LABEL[row.id] = row.id
}
STATUS_BY_LABEL["for sale"] = "disponible"
STATUS_BY_LABEL.available = "disponible"
STATUS_BY_LABEL.reserved = "reservada"
STATUS_BY_LABEL.reservado = "reservada"
STATUS_BY_LABEL.sold = "vendida"
STATUS_BY_LABEL.vendido = "vendida"
STATUS_BY_LABEL["no disponible"] = "bloqueada"
STATUS_BY_LABEL.unavailable = "bloqueada"

export type GewinUnitRow = {
  id: string
  codigo: string
  descripcion: string
  cluster: string
  tipo: string
  operacion: "venta" | "alquiler"
  estado: UnitStatus
  precio: number | null
  mostrarPrecio: boolean
  notas: string
}

export type GewinSnapshot = {
  ephemeral: boolean
  showPrices: boolean
  showAvailability: boolean
  units: GewinUnitRow[]
}

function wayraOf(db: Database) {
  const project = db.projects.find((item) => item.slug === "wayra")
  if (!project) return null
  const list = db.price_lists.find((item) => item.project_id === project.id && item.visibilidad === "public") ?? db.price_lists.find((item) => item.project_id === project.id)
  return { project, list }
}

function clusterOf(unit: Unit, floors: { id: string; nombre: string }[]) {
  return floors.find((floor) => floor.id === unit.floor_id)?.nombre ?? "—"
}

function descripcionOf(codigo: string, tipo: string) {
  const source = wayraUnitsById[codigo]
  if (source?.tipo === "local" || tipo === "local") return "Local comercial"
  return source?.tipologia ?? "Departamento"
}

export async function loadGewin(): Promise<GewinSnapshot | null> {
  return withDb((db) => {
    const found = wayraOf(db)
    if (!found) return null
    const { project, list } = found
    const units = db.units
      .filter((unit) => unit.project_id === project.id)
      .map((unit) => ({
        id: unit.id,
        codigo: unit.codigo,
        descripcion: descripcionOf(unit.codigo, unit.tipo),
        cluster: clusterOf(unit, db.floors),
        tipo: unit.tipo,
        operacion: unit.operacion === "alquiler" ? "alquiler" as const : "venta" as const,
        estado: unit.estado,
        precio: list ? db.unit_prices.find((row) => row.unit_id === unit.id && row.price_list_id === list.id)?.precio ?? null : null,
        mostrarPrecio: unit.mostrar_precio !== false,
        notas: unit.notas_internas ?? "",
      }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }))
    return {
      ephemeral: ephemeralStore(),
      showPrices: Boolean(project.settings.show_prices),
      showAvailability: Boolean(project.settings.show_availability_colors),
      units,
    }
  })
}

export type UnitPatch = {
  estado?: UnitStatus
  precio?: number | null
  mostrarPrecio?: boolean
  operacion?: "venta" | "alquiler"
  notas?: string
}

export async function patchGewinUnit(codigo: string, patch: UnitPatch) {
  return withDb((db) => {
    const found = wayraOf(db)
    if (!found?.list) return null
    const unit = db.units.find((item) => item.project_id === found.project.id && item.codigo === codigo)
    if (!unit) return null
    applyPatch(db, unit, found.list.id, patch)
    return true
  })
}

function applyPatch(db: { unit_prices: { unit_id: string; price_list_id: string; precio: number }[] }, unit: Unit, listId: string, patch: UnitPatch) {
  if (patch.estado) unit.estado = patch.estado
  if (patch.operacion) unit.operacion = patch.operacion
  if (patch.mostrarPrecio != null) unit.mostrar_precio = patch.mostrarPrecio
  if (patch.notas != null) unit.notas_internas = patch.notas
  if (patch.precio !== undefined) {
    const row = db.unit_prices.find((item) => item.unit_id === unit.id && item.price_list_id === listId)
    if (patch.precio == null) {
      if (row) db.unit_prices.splice(db.unit_prices.indexOf(row), 1)
    } else if (row) row.precio = patch.precio
    else db.unit_prices.push({ unit_id: unit.id, price_list_id: listId, precio: patch.precio })
  }
  unit.updated_at = new Date().toISOString()
  unit.updated_by = GEWIN_USER_ID
  unit.version += 1
}

export async function patchGewinSettings(flags: { showPrices?: boolean; showAvailability?: boolean }) {
  return withDb((db) => {
    const project = db.projects.find((item) => item.slug === "wayra")
    if (!project) return false
    if (flags.showPrices != null) project.settings.show_prices = flags.showPrices
    if (flags.showAvailability != null) project.settings.show_availability_colors = flags.showAvailability
    return true
  })
}

export function parseStatus(value: string): UnitStatus | null {
  const key = value.trim().toLowerCase()
  return STATUS_BY_LABEL[key] ?? null
}

export function statusLabel(id: string) {
  return GEWIN_STATUSES.find((row) => row.id === id)?.label ?? id
}

export function offerLabel(operacion: string) {
  return operacion === "alquiler" ? "EN ALQUILER" : "EN VENTA"
}

export function parseOffer(value: string): "venta" | "alquiler" | null {
  const key = value.trim().toLowerCase()
  if (key === "for sale" || key === "en venta" || key === "venta" || key === "sale") return "venta"
  if (key === "for rent" || key === "en alquiler" || key === "alquiler" || key === "rent") return "alquiler"
  return null
}

export function csvTemplate(units: GewinUnitRow[]) {
  const header = ["ID", "Unit description", "Cluster", "Availability Status", "Price Amount", "Price Currency", "Offer Type"]
  const lines = [header.join(",")]
  for (const unit of units) {
    lines.push(
      [
        csvCell(unit.codigo),
        csvCell(unit.descripcion),
        csvCell(unit.cluster),
        csvCell(statusLabel(unit.estado)),
        unit.precio == null ? "" : String(unit.precio),
        "USD",
        offerLabel(unit.operacion),
      ].join(","),
    )
  }
  return `\uFEFF${lines.join("\n")}\n`
}

function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  const source = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else cell += char
      continue
    }
    if (char === '"') quoted = true
    else if (char === ",") {
      row.push(cell)
      cell = ""
    } else if (char === "\n") {
      row.push(cell.replace(/\r$/, ""))
      rows.push(row)
      row = []
      cell = ""
    } else cell += char
  }
  if (cell.length || row.length) {
    row.push(cell.replace(/\r$/, ""))
    rows.push(row)
  }
  return rows.filter((item) => item.some((value) => value.trim()))
}

export async function importGewinCsv(text: string) {
  const rows = parseCsv(text)
  if (!rows.length) return { updated: 0, errors: ["El archivo está vacío."] }
  const header = rows[0].map((cell) => cell.trim().toLowerCase())
  const col = (name: string) => header.indexOf(name.toLowerCase())
  const idCol = col("id")
  const statusCol = col("availability status")
  const priceCol = col("price amount")
  const offerCol = col("offer type")
  if (idCol < 0) return { updated: 0, errors: ["Falta la columna ID."] }
  const errors: string[] = []
  let updated = 0
  await withDb((db) => {
    const found = wayraOf(db)
    if (!found?.list) {
      errors.push("No está el proyecto Wayra.")
      return
    }
    for (const cells of rows.slice(1)) {
      const codigo = (cells[idCol] ?? "").trim()
      if (!codigo) continue
      const unit = db.units.find((item) => item.project_id === found.project.id && item.codigo === codigo)
      if (!unit) {
        errors.push(`Unidad ${codigo} no es de Wayra.`)
        continue
      }
      const patch: UnitPatch = {}
      if (statusCol >= 0 && cells[statusCol]?.trim()) {
        const estado = parseStatus(cells[statusCol])
        if (!estado) {
          errors.push(`${codigo}: disponibilidad «${cells[statusCol]}» no es válida.`)
          continue
        }
        patch.estado = estado
      }
      if (priceCol >= 0 && cells[priceCol]?.trim()) {
        const precio = Number(cells[priceCol].replace(/\s/g, "").replace(",", "."))
        if (!Number.isFinite(precio) || precio < 0) {
          errors.push(`${codigo}: el precio no es un número.`)
          continue
        }
        patch.precio = precio
      }
      if (offerCol >= 0 && cells[offerCol]?.trim()) {
        const operacion = parseOffer(cells[offerCol])
        if (!operacion) {
          errors.push(`${codigo}: tipo de oferta «${cells[offerCol]}» no es válido.`)
          continue
        }
        patch.operacion = operacion
      }
      applyPatch(db, unit, found.list.id, patch)
      updated += 1
    }
  })
  return { updated, errors }
}

export type GewinLead = { nombre: string; email: string; telefono: string; createdAt: string }

export async function loadGewinLeads(): Promise<GewinLead[]> {
  const fromFile = await readPublicLeads()
  const fromDb = await withDb((db) => {
    const project = db.projects.find((item) => item.slug === "wayra")
    if (!project) return []
    return db.leads
      .filter((lead) => lead.project_id === project.id)
      .map((lead) => ({
        nombre: lead.nombre,
        email: lead.email ?? "",
        telefono: lead.telefono ?? "",
        createdAt: lead.created_at,
      }))
  })
  const merged = [...(fromDb ?? []), ...fromFile]
  const seen = new Set<string>()
  return merged
    .filter((lead) => {
      const key = `${lead.email}|${lead.createdAt}|${lead.nombre}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

async function readPublicLeads(): Promise<GewinLead[]> {
  try {
    const raw = await readFile(path.join(process.cwd(), "data", "leads.json"), "utf8")
    const rows = JSON.parse(raw) as { project?: string; name?: string; email?: string; phone?: string; createdAt?: string }[]
    if (!Array.isArray(rows)) return []
    return rows
      .filter((row) => row.project === "wayra")
      .map((row) => ({
        nombre: row.name ?? "",
        email: row.email ?? "",
        telefono: row.phone ?? "",
        createdAt: row.createdAt ?? "",
      }))
  } catch {
    return []
  }
}
