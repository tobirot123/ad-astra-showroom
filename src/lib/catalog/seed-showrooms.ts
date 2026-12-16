import havLotsJson from "@/lib/demo/hav-lots.json"
import { seedId } from "@/lib/domain/ids"
import type { Database, Project, Unit, UnitStatus } from "@/lib/domain/types"
import { wayraUnitsById } from "@/lib/wayra/units"
import wayraUnitsJson from "@/lib/wayra/units.json"

const ORG = seedId(10)

type WayraSeed = {
  id: string
  tipo: string
  piso: string
  tipologia: string
  vista: string | null
  cubierta: number
  semicubierta: number
  descubierta: number
  total: number
  precioUsd: number | null
  estado: string | null
}

type HavSeed = {
  lote: number
  m2: number
  estado: string
  precio_contado_usd: number | null
}

function panelEstado(estado: string | null | undefined): UnitStatus {
  if (estado === "reservado" || estado === "reservada") return "reservada"
  if (estado === "vendido" || estado === "vendida") return "vendida"
  return "disponible"
}

function settings(flags: { colors: boolean; prices: boolean }): Project["settings"] {
  return {
    request_expiry_hours: 48,
    public_pending_display: "available",
    lead_required_for_request: false,
    escalate_to_superadmin: false,
    approver_user_ids: [],
    show_availability_colors: flags.colors,
    show_prices: flags.prices,
  }
}

function blankUnit(input: {
  id: string
  projectId: string
  buildingId: string
  floorId: string | null
  codigo: string
  tipo: Unit["tipo"]
  m2: number | null
  estado: UnitStatus
  iso: string
}): Unit {
  return {
    id: input.id,
    project_id: input.projectId,
    floor_id: input.floorId,
    building_id: input.buildingId,
    typology_id: null,
    codigo: input.codigo,
    tipo: input.tipo,
    ambientes: null,
    dormitorios: null,
    banos: null,
    m2_cubiertos: input.m2,
    m2_semicubiertos: null,
    m2_descubiertos: null,
    m2_totales: input.m2,
    orientacion: null,
    vista: null,
    tour_url: null,
    operacion: "venta",
    estado: input.estado,
    pending_request_id: null,
    reserved_by_user_id: null,
    reserved_lead_id: null,
    mostrar_precio: false,
    destacada: false,
    notas_internas: null,
    custom_values: {},
    overrides: [],
    version: 1,
    updated_at: input.iso,
    updated_by: null,
  }
}

/** Fills the empty Tipología column from the Wayra unit list. Prices stay empty. */
export function assignWayraTypologies(db: Database) {
  const project = db.projects.find((item) => item.slug === "wayra")
  if (!project) return
  const byName = new Map<string, string>()
  for (const typology of db.typologies) {
    if (typology.project_id === project.id) byName.set(typology.nombre, typology.id)
  }
  let seq = 0
  for (const unit of db.units) {
    if (unit.project_id !== project.id || unit.typology_id) continue
    const source = wayraUnitsById[unit.codigo]
    const nombre = source?.tipo === "local" ? "Local comercial" : source?.tipologia
    if (!nombre) continue
    let id = byName.get(nombre)
    if (!id) {
      id = seedId(8300 + seq)
      seq += 1
      while (db.typologies.some((item) => item.id === id)) {
        id = seedId(8300 + seq)
        seq += 1
      }
      db.typologies.push({
        id,
        project_id: project.id,
        nombre,
        ambientes: 0,
        dormitorios: 0,
        banos: 0,
        m2_cubiertos: 0,
        m2_semicubiertos: 0,
        m2_descubiertos: 0,
        m2_totales: 0,
        descripcion: "",
        custom_values: {},
        tour_url: null,
      })
      byName.set(nombre, id)
    }
    unit.typology_id = id
  }
}

/** Registers every live showroom in the shared project/unit tables. */
export function appendShowrooms(db: Database, iso: string) {
  const wayraId = seedId(8000)
  const havId = seedId(8001)
  const wayraBuilding = seedId(8010)
  const havBuilding = seedId(8011)
  const wayraList = seedId(8200)
  const havList = seedId(8201)

  db.projects.push(
    {
      id: wayraId,
      organization_id: ORG,
      nombre: "Wayra Boulevard",
      slug: "wayra",
      dominio: null,
      estado: "published",
      moneda: "USD",
      descripcion: "Showroom de Wayra Boulevard en Ramblas del Plata.",
      direccion: "Av. España 2040, Buenos Aires",
      fecha_entrega: null,
      contacto: { whatsapp: "5491126935384", email: "", telefono: "+54 9 11 2693-5384" },
      settings: settings({ colors: false, prices: false }),
      locale: "es",
      idiomas: ["es"],
      monedas: ["USD"],
      lat: -34.62134,
      lng: -58.3461,
      redes: { instagram: "https://www.instagram.com/gewinrealestate/?hl=es" },
      updated_at: iso,
    },
    {
      id: havId,
      organization_id: ORG,
      nombre: "Haras Andrea Virginia",
      slug: "hav",
      dominio: null,
      estado: "published",
      moneda: "USD",
      descripcion: "Lotes en Plomer, General Las Heras.",
      direccion: "Plomer, General Las Heras",
      fecha_entrega: null,
      contacto: { whatsapp: "5491134298884", email: "gruposigales@hotmail.com", telefono: "+54 11 3429-8884" },
      settings: settings({ colors: false, prices: true }),
      locale: "es",
      idiomas: ["es"],
      monedas: ["USD"],
      lat: null,
      lng: null,
      redes: {},
      updated_at: iso,
    },
  )

  db.buildings.push(
    { id: wayraBuilding, project_id: wayraId, nombre: "Wayra Boulevard", tipo: "torre", parent_id: null, orden: 1 },
    { id: havBuilding, project_id: havId, nombre: "Lotes", tipo: "loteo", parent_id: null, orden: 1 },
  )

  db.price_lists.push(
    { id: wayraList, project_id: wayraId, nombre: "Contado", moneda: "USD", visibilidad: "public", vigente_desde: null, vigente_hasta: null, regla: null },
    { id: havList, project_id: havId, nombre: "Contado", moneda: "USD", visibilidad: "public", vigente_desde: null, vigente_hasta: null, regla: null },
  )

  const floorIds = new Map<string, string>()
  const floors = ["SS", "PB", "1", "2", "3", "4", "5", "6"]
  floors.forEach((piso, index) => {
    const id = seedId(8100 + index)
    floorIds.set(piso, id)
    db.floors.push({
      id,
      building_id: wayraBuilding,
      project_id: wayraId,
      nombre: piso === "PB" ? "Planta baja" : piso === "SS" ? "Subsuelo" : `Piso ${piso}`,
      numero: piso === "SS" ? -1 : piso === "PB" ? 0 : Number(piso),
      orden: index,
    })
  })

  ;(wayraUnitsJson as WayraSeed[]).forEach((unit, index) => {
    const id = seedId(20000 + index)
    db.units.push(
      blankUnit({
        id,
        projectId: wayraId,
        buildingId: wayraBuilding,
        floorId: floorIds.get(unit.piso) ?? null,
        codigo: unit.id,
        tipo: unit.tipo === "local" ? "local" : "departamento",
        m2: unit.total,
        estado: panelEstado(unit.estado),
        iso,
      }),
    )
    db.units[db.units.length - 1].mostrar_precio = true
    if (unit.precioUsd != null) db.unit_prices.push({ unit_id: id, price_list_id: wayraList, precio: unit.precioUsd })
  })
  assignWayraTypologies(db)

  ;(havLotsJson as HavSeed[]).forEach((lot, index) => {
    const id = seedId(40000 + index)
    db.units.push(
      blankUnit({
        id,
        projectId: havId,
        buildingId: havBuilding,
        floorId: null,
        codigo: String(lot.lote),
        tipo: "lote",
        m2: lot.m2,
        estado: panelEstado(lot.estado),
        iso,
      }),
    )
    if (lot.precio_contado_usd != null) db.unit_prices.push({ unit_id: id, price_list_id: havList, precio: lot.precio_contado_usd })
  })
}
