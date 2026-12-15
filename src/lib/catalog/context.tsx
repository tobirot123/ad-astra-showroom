"use client"

import { createContext, useContext } from "react"
import type { PublicCatalog, PublicEstado } from "@/lib/catalog/public"

const CatalogContext = createContext<PublicCatalog | null>(null)

export function CatalogProvider({ value, children }: { value: PublicCatalog | null; children: React.ReactNode }) {
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  return useContext(CatalogContext)
}

export function useLiveUnit(codigo: string, fallback: { estado: PublicEstado | null; precioUsd: number | null }) {
  const row = useContext(CatalogContext)?.units[codigo]
  if (!row) return fallback
  return { estado: row.estado, precioUsd: row.precioUsd }
}
