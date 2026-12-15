import { publicUrl } from "@/lib/showroom/links"
import { unitPlan } from "@/lib/wayra/unit-plans"
import { floorForPiso, wayraFloors, wayraUnitsById } from "@/lib/wayra/units"
import { STOPS, type Stop } from "@/lib/wayra/media"

export type WayraFormat = "gallery" | "3d" | "2d"

export type WayraSceneName = "spin" | "top" | "plantas" | "galeria" | "amenities" | "ubicacion" | "contacto"

export type WayraQuery = {
  cover: boolean
  scene: WayraSceneName
  stop: Stop
  floorId: string
  unit: string | null
  format: WayraFormat
}

const FLOOR_IDS = new Set(wayraFloors.map((floor) => floor.id))

export function coverQuery(): WayraQuery {
  return { cover: true, scene: "spin", stop: 0, floorId: "PB", unit: null, format: "3d" }
}

export function defaultFormat(unitId: string): WayraFormat {
  const plan = unitPlan(unitId)
  if (plan?.plan3d) return "3d"
  if (plan?.plan2d) return "2d"
  return "gallery"
}

function asStop(value: string | undefined): Stop {
  const n = Number(value)
  return (STOPS as readonly number[]).includes(n) ? (n as Stop) : 0
}

function asFormat(value: string | undefined, unitId: string | null): WayraFormat {
  const token = (value ?? "").toLowerCase()
  const asked: WayraFormat = token === "2d" || token === "planos" ? "2d" : token === "galeria" || token === "gallery" || token === "renders" ? "gallery" : "3d"
  if (!unitId) return asked
  const plan = unitPlan(unitId)
  if (asked === "3d" && !plan?.plan3d) return plan?.plan2d ? "2d" : "gallery"
  if (asked === "2d" && !plan?.plan2d) return plan?.plan3d ? "3d" : "gallery"
  return asked
}

export function parseWayraQuery(input: {
  vista?: string
  angulo?: string
  piso?: string
  unidad?: string
  formato?: string
}): WayraQuery {
  const unidad = (input.unidad ?? "").toUpperCase()
  const unit = wayraUnitsById[unidad] ? unidad : null
  const floorFromUnit = unit ? floorForPiso(wayraUnitsById[unit].piso).id : null
  const piso = (input.piso ?? "").toUpperCase()
  const floorId = floorFromUnit ?? (FLOOR_IDS.has(piso) ? piso : FLOOR_IDS.has(input.piso ?? "") ? (input.piso as string) : "PB")
  const format = asFormat(input.formato, unit)
  const stop = asStop(input.angulo)
  const vista = (input.vista ?? "").toLowerCase()

  if (!unit && !vista) return coverQuery()

  if (unit) {
    return { cover: false, scene: "plantas", stop, floorId, unit, format }
  }

  if (vista === "terraza" || vista === "top") {
    return { cover: false, scene: "top", stop: 0, floorId, unit: null, format }
  }
  if (vista === "plantas") {
    return { cover: false, scene: "plantas", stop, floorId, unit: null, format }
  }
  if (vista === "galeria" || vista === "exteriores") {
    return { cover: false, scene: "galeria", stop, floorId, unit: null, format }
  }
  if (vista === "amenities") {
    return { cover: false, scene: "amenities", stop, floorId, unit: null, format }
  }
  if (vista === "ubicacion") {
    return { cover: false, scene: "ubicacion", stop, floorId, unit: null, format }
  }
  if (vista === "contacto") {
    return { cover: false, scene: "contacto", stop, floorId, unit: null, format }
  }
  return { cover: false, scene: "spin", stop, floorId, unit: null, format }
}

export function wayraPath(view: WayraQuery) {
  if (view.cover) return "/s/wayra"
  const params = new URLSearchParams()
  if (view.unit) {
    params.set("unidad", view.unit)
    params.set("formato", view.format === "gallery" ? "galeria" : view.format)
  } else if (view.scene === "spin") {
    params.set("vista", "exterior")
    params.set("angulo", String(view.stop))
  } else if (view.scene === "top") {
    params.set("vista", "terraza")
  } else if (view.scene === "plantas") {
    params.set("vista", "plantas")
    params.set("piso", view.floorId)
  } else {
    params.set("vista", view.scene)
  }
  const search = params.toString()
  return search ? `/s/wayra?${search}` : "/s/wayra"
}

export function wayraUrl(view: WayraQuery) {
  return publicUrl(wayraPath(view))
}

export function wayraUnitUrl(unitId: string, format?: WayraFormat) {
  const unit = wayraUnitsById[unitId.toUpperCase()]
  if (!unit) return publicUrl("/s/wayra")
  return wayraUrl({
    cover: false,
    scene: "plantas",
    stop: 0,
    floorId: floorForPiso(unit.piso).id,
    unit: unit.id,
    format: format ?? defaultFormat(unit.id),
  })
}
