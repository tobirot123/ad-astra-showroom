import havLotsJson from "@/lib/demo/hav-lots.json"
import { withDb } from "@/lib/repo"
import wayraUnitsJson from "@/lib/wayra/units.json"

export type PublicEstado = "disponible" | "reservado" | "vendido" | "alquilado" | "no_disponible"

export type PublicCatalog = {
  slug: string
  showAvailabilityColors: boolean
  showPrices: boolean
  units: Record<string, { estado: PublicEstado; precioUsd: number | null; mostrarPrecio: boolean }>
}

export function toPublicEstado(estado: string | null | undefined): PublicEstado {
  if (estado === "reservada" || estado === "reservado") return "reservado"
  if (estado === "vendida" || estado === "vendido") return "vendido"
  if (estado === "alquilada" || estado === "alquilado") return "alquilado"
  if (estado === "bloqueada" || estado === "oculta" || estado === "pausa" || estado === "no_disponible") return "no_disponible"
  return "disponible"
}

function seedCatalog(slug: string): PublicCatalog | null {
  if (slug === "wayra") {
    const units: PublicCatalog["units"] = {}
    for (const unit of wayraUnitsJson as { id: string; estado: string | null; precioUsd: number | null }[]) {
      units[unit.id] = { estado: toPublicEstado(unit.estado), precioUsd: unit.precioUsd ?? null, mostrarPrecio: true }
    }
    return { slug, showAvailabilityColors: false, showPrices: false, units }
  }
  if (slug === "hav") {
    const units: PublicCatalog["units"] = {}
    for (const lot of havLotsJson as { lote: number; estado: string; precio_contado_usd: number | null }[]) {
      units[String(lot.lote)] = { estado: toPublicEstado(lot.estado), precioUsd: lot.precio_contado_usd ?? null, mostrarPrecio: true }
    }
    return { slug, showAvailabilityColors: false, showPrices: true, units }
  }
  return null
}

/** Commercial fields the panel writes, keyed by the unit code the showroom already uses. */
export async function loadPublicProject(slug: string): Promise<PublicCatalog | null> {
  try {
    return await withDb((db) => {
    const project = db.projects.find((item) => item.slug === slug)
    if (!project) return null
    const list = db.price_lists.find((item) => item.project_id === project.id && item.visibilidad === "public")
    const units: PublicCatalog["units"] = {}
    for (const unit of db.units) {
      if (unit.project_id !== project.id) continue
      const price = list ? db.unit_prices.find((row) => row.unit_id === unit.id && row.price_list_id === list.id) : undefined
      units[unit.codigo] = {
        estado: toPublicEstado(unit.estado),
        precioUsd: price?.precio ?? null,
        mostrarPrecio: unit.mostrar_precio !== false,
      }
    }
    return {
      slug,
      showAvailabilityColors: Boolean(project.settings.show_availability_colors),
      showPrices: Boolean(project.settings.show_prices),
      units,
    }
    })
  } catch {
    return seedCatalog(slug)
  }
}
