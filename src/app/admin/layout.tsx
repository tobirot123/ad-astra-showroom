import type { ReactNode } from "react"
import { ephemeralStore } from "@/lib/demo/store"
import "./admin.css"

export const dynamic = "force-dynamic"

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {ephemeralStore() ? (
        <p role="status" data-testid="admin-ephemeral" className="bg-[#c4a574] px-4 py-2 text-center text-sm text-[#1c1915]">
          Los cambios no se guardan de forma permanente hasta conectar la base de datos.
        </p>
      ) : null}
      {children}
    </>
  )
}
