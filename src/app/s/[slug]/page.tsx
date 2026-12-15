import nextDynamic from "next/dynamic"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CatalogProvider } from "@/lib/catalog/context"
import { loadPublicProject } from "@/lib/catalog/public"
import { havLotsByNumber } from "@/lib/demo/seed-hav"
import { wayraUnitsById } from "@/lib/wayra/units"

export const dynamic = "force-dynamic"

const HavApp = nextDynamic(() => import("@/components/web3d/hav-app").then((mod) => mod.HavApp))
const WayraApp = nextDynamic(() => import("@/components/web3d/wayra/wayra-app").then((mod) => mod.WayraApp))

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  if (slug === "wayra") {
    return {
      title: "Wayra Boulevard · Showroom",
      description:
        "Showroom de Wayra Boulevard en Ramblas del Plata, Costanera Sur. Gewin Real Estate · Aisenson.",
    }
  }
  if (slug === "hav") {
    return {
      title: "Haras Andrea Virginia · Showroom",
      description: "Lotes en Plomer, General Las Heras. Barrio Haras Andrea Virginia.",
    }
  }
  return { title: "Showroom" }
}

export default async function ShowroomPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ lote?: string; unidad?: string }>
}) {
  const { slug } = await params
  const query = await searchParams

  if (slug === "hav") {
    const parsed = query.lote ? Number(query.lote) : NaN
    const initialLote = Number.isInteger(parsed) && havLotsByNumber[parsed] ? parsed : null
    const catalog = await loadPublicProject("hav")
    return (
      <CatalogProvider value={catalog}>
        <HavApp initialLote={initialLote} />
      </CatalogProvider>
    )
  }

  if (slug === "wayra") {
    const requested = (query.unidad ?? "").toUpperCase()
    const initialUnit = wayraUnitsById[requested] ? requested : null
    const catalog = await loadPublicProject("wayra")
    return (
      <CatalogProvider value={catalog}>
        <WayraApp initialUnit={initialUnit} />
      </CatalogProvider>
    )
  }

  notFound()
}
