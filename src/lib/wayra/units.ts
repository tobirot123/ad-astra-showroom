import raw from "./units.json"

export type UnitStatus = "disponible" | "reservado" | "vendido"
export type UnitKind = "departamento" | "local"

export type WayraUnit = {
  id: string
  tipo: UnitKind
  piso: string
  tipologia: string
  vista: string | null
  cubierta: number
  semicubierta: number
  descubierta: number
  balcon: number | null
  terraza: number | null
  total: number
  precioUsd: number | null
  estado: UnitStatus | null
  financiacion: string | null
}

/**
 * Units come from units.csv (109 departamentos + 7 locales).
 * Prices, financing and availability are empty on purpose for v1.
 * Flip the flags below when that list arrives — same idea as HAV's
 * `showAvailabilityColors`. While they stay false, the UI is neutral
 * and does not render a price or a quote.
 */
export const showAvailabilityColors = false
export const showPrices = false

export const wayraUnits = raw as WayraUnit[]

export const wayraUnitsById: Record<string, WayraUnit> = Object.fromEntries(
  wayraUnits.map((unit) => [unit.id, unit]),
)

export const WAYRA_WHATSAPP = "5491126935384"
export const WAYRA_PHONE = "+54 9 11 2693-5384"

export const wayraContact = {
  project: "Wayra Boulevard",
  developer: "Gewin Real Estate",
  architect: "Aisenson",
  place: "Ramblas del Plata, Costanera Sur, CABA",
  address: "Av. España 2040",
  /** Official GCBA pin for Ramblas del Plata (Av. España 2040). */
  lat: -34.62134,
  lng: -58.3461,
  whatsapp: WAYRA_WHATSAPP,
  phone: WAYRA_PHONE,
}

export type WayraFloor = {
  id: string
  label: string
  short: string
  /** Row key in units.csv. Null for the garage level, which has no units. */
  piso: string | null
  plan2d: string
  plan3d: string | null
}

export const wayraFloors: WayraFloor[] = [
  {
    id: "SS",
    label: "Subsuelo",
    short: "SS",
    piso: null,
    plan2d: "/wayra/plantas/2d/planta-subsuelo.webp",
    plan3d: null,
  },
  {
    id: "PB",
    label: "Planta baja",
    short: "PB",
    piso: "PB",
    plan2d: "/wayra/plantas/2d/planta-baja.webp",
    plan3d: "/wayra/plantas/3d/planta-baja.webp",
  },
  {
    id: "1",
    label: "Piso 1",
    short: "1",
    piso: "1",
    plan2d: "/wayra/plantas/2d/planta-1.webp",
    plan3d: "/wayra/plantas/3d/planta-1.webp",
  },
  {
    id: "2",
    label: "Piso 2",
    short: "2",
    piso: "2",
    plan2d: "/wayra/plantas/2d/planta-2.webp",
    plan3d: "/wayra/plantas/3d/planta-2.webp",
  },
  {
    id: "3",
    label: "Piso 3",
    short: "3",
    piso: "3",
    plan2d: "/wayra/plantas/2d/planta-3.webp",
    plan3d: "/wayra/plantas/3d/planta-3.webp",
  },
  {
    id: "4",
    label: "Piso 4",
    short: "4",
    piso: "4",
    plan2d: "/wayra/plantas/2d/planta-4.webp",
    plan3d: "/wayra/plantas/3d/planta-4.webp",
  },
  {
    id: "5",
    label: "Piso 5",
    short: "5",
    piso: "5",
    plan2d: "/wayra/plantas/2d/planta-5.webp",
    plan3d: "/wayra/plantas/3d/planta-5.webp",
  },
  {
    id: "6",
    label: "Piso 6",
    short: "6",
    piso: "6",
    plan2d: "/wayra/plantas/2d/planta-6.webp",
    plan3d: "/wayra/plantas/3d/planta-6.webp",
  },
]

export function floorById(id: string) {
  return wayraFloors.find((floor) => floor.id === id) ?? wayraFloors[1]
}

export function floorForPiso(piso: string) {
  return wayraFloors.find((floor) => floor.piso === piso) ?? wayraFloors[1]
}

export function unitsOnFloor(piso: string | null) {
  if (!piso) return []
  return wayraUnits
    .filter((unit) => unit.piso === piso)
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id, "es", { numeric: true }))
}

export function floorLabel(piso: string) {
  if (piso === "PB") return "Planta baja"
  return `Piso ${piso}`
}

export function tipologiaLabel(value: string) {
  const lower = value.toLowerCase()
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

export function unitTitle(unit: WayraUnit) {
  return unit.tipo === "local" ? `Local ${unit.id}` : `Unidad ${unit.id}`
}

export function formatM2(value: number) {
  return new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatUsd(value: number) {
  return `U$D ${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(value)}`
}

export function statusLabel(status: string) {
  if (status === "vendido") return "Vendido"
  if (status === "reservado") return "Reservado"
  if (status === "alquilado") return "Alquilado"
  if (status === "no_disponible") return "No disponible"
  if (status === "disponible") return "Disponible"
  return ""
}

export function areaRows(unit: WayraUnit) {
  const rows: { label: string; value: number }[] = []
  if (unit.cubierta > 0) rows.push({ label: "Cubiertos", value: unit.cubierta })
  if (unit.semicubierta > 0) rows.push({ label: "Semicubiertos", value: unit.semicubierta })
  const split = (unit.balcon ?? 0) > 0 || (unit.terraza ?? 0) > 0
  if (split) {
    if ((unit.balcon ?? 0) > 0) rows.push({ label: "Balcón", value: unit.balcon as number })
    if ((unit.terraza ?? 0) > 0) rows.push({ label: "Terraza", value: unit.terraza as number })
  } else if (unit.descubierta > 0) {
    rows.push({ label: "Descubiertos", value: unit.descubierta })
  }
  if (unit.total > 0) rows.push({ label: "Total", value: unit.total })
  return rows
}

/**
 * The pack does not assign U_01–U_10 to a UF. These are typology
 * stand-ins so the sheet is not empty; the caption says so.
 */
const REFERENCE_BY_TIPO: Record<string, string> = {
  MONOAMBIENTE: "/wayra/unidades/u-05.webp",
  "1 AMBIENTE Y MEDIO": "/wayra/unidades/u-01.webp",
  "2 AMBIENTES": "/wayra/unidades/u-02.webp",
  "3 AMBIENTES": "/wayra/unidades/u-03.webp",
  "3 AMBIENTES CON TERRAZA": "/wayra/unidades/u-09.webp",
  "4 AMBIENTES": "/wayra/unidades/u-04.webp",
  "4 AMBIENTES CON TERRAZA": "/wayra/unidades/u-10.webp",
  "LOCAL COMERCIAL": "/wayra/exteriores/03-boulevard.webp",
}

/** u-07.webp is a provisional copy of u-06, so it is not a separate slide. */
const U06 = "/wayra/unidades/u-06.webp"
const U07 = "/wayra/unidades/u-07.webp"
const INTERIOR_RENDERS = [
  "/wayra/unidades/u-01.webp",
  "/wayra/unidades/u-02.webp",
  "/wayra/unidades/u-03.webp",
  "/wayra/unidades/u-04.webp",
  "/wayra/unidades/u-05.webp",
  U06,
  "/wayra/unidades/u-08.webp",
  "/wayra/unidades/u-09.webp",
  "/wayra/unidades/u-10.webp",
]

const CAVA_RENDER = "/wayra/unidades/cava.webp"

export const REFERENCE_CAPTION = "Imágenes ilustrativas de referencia"

export function referenceRender(unit: WayraUnit) {
  return {
    src: REFERENCE_BY_TIPO[unit.tipologia] ?? "/wayra/unidades/u-06.webp",
    caption: unit.tipo === "local" ? "Boulevard y locales" : REFERENCE_CAPTION,
  }
}

/** Typology still first, then the other interiors once each, cava last. Shops stay on their single image. */
export function referenceGallery(unit: WayraUnit) {
  if (unit.tipo === "local") return [referenceRender(unit)]
  const assigned = REFERENCE_BY_TIPO[unit.tipologia] ?? U06
  const first = assigned === U07 ? U06 : assigned
  const rest = INTERIOR_RENDERS.filter((src) => src !== first)
  return [first, ...rest, CAVA_RENDER].map((src) => ({ src, caption: REFERENCE_CAPTION }))
}

export const WAYRA_INSTAGRAM = "https://www.instagram.com/gewinrealestate/?hl=es"

export function whatsappLink(unit: WayraUnit) {
  const noun = unit.tipo === "local" ? `el local ${unit.id}` : `la unidad ${unit.id}`
  const text = `Hola, quiero consultar por ${noun} de Wayra Boulevard.`
  return `https://api.whatsapp.com/send/?phone=${WAYRA_WHATSAPP}&text=${encodeURIComponent(text)}&type=phone_number&app_absent=0`
}

export function whatsappProjectLink() {
  return "https://api.whatsapp.com/send/?phone=5491126935384&text=Hola%2C+me+gustar%C3%ADa+recibir+m%C3%A1s+informaci%C3%B3n+de+Gewin&type=phone_number&app_absent=0"
}
