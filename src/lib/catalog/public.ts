import { withDb } from "@/lib/repo"

export type PublicEstado = "disponible" | "reservado" | "vendido"

export type PublicCatalog = {
  slug: string
  showAvailabilityColors: boolean
  showPrices: boolean
  units: Record<string, { estado: PublicEstado; precioUsd: number | null }>
}

export function toPublicEstado(estado: string | null | undefined): PublicEstado {
  if (estado === "reservada" || estado === "reservado") return "reservado"
  if (estado === "vendida" || estado === "vendido") return "vendido"
  return "disponible"
}

/** Commercial fields the panel writes, keyed by the unit code the showroom already uses. */
export async function loadPublicProject(slug: string): Promise<PublicCatalog | null> {
  return withDb((db) => {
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
      }
    }
    return {
      slug,
      showAvailabilityColors: Boolean(project.settings.show_availability_colors),
      showPrices: Boolean(project.settings.show_prices),
      units,
    }
  })
}
