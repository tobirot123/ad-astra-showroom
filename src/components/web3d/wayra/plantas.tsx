"use client"

import { useMemo, useState } from "react"
import type { GalleryItem } from "@/lib/wayra/media"
import {
  floorById,
  floorForPiso,
  floorLabel,
  showAvailabilityColors,
  tipologiaLabel,
  unitsOnFloor,
  wayraFloors,
  wayraUnits,
  type WayraUnit,
} from "@/lib/wayra/units"

export function Plantas({
  floorId,
  mode,
  selectedId,
  onFloor,
  onMode,
  onOpenUnit,
  onOpenPlan,
}: {
  floorId: string
  mode: "2d" | "3d"
  selectedId: string | null
  onFloor: (id: string) => void
  onMode: (mode: "2d" | "3d") => void
  onOpenUnit: (id: string) => void
  onOpenPlan: (item: GalleryItem) => void
}) {
  const [query, setQuery] = useState("")
  const floor = floorById(floorId)
  const view = mode === "3d" && floor.plan3d ? "3d" : "2d"
  const plan = view === "3d" && floor.plan3d ? floor.plan3d : floor.plan2d
  const units = unitsOnFloor(floor.piso)
  const q = query.trim().toLowerCase()
  const visible = useMemo(() => (q ? units.filter((unit) => matches(unit, q)) : units), [units, q])
  const elsewhere = useMemo(() => {
    if (!q) return []
    return wayraUnits.filter((unit) => unit.piso !== floor.piso && matches(unit, q)).slice(0, 6)
  }, [q, floor.piso])

  return (
    <section className="ph-stage" data-testid="wayra-plantas" aria-label="Plantas">
      <p className="ph-floatchip">{floor.label}</p>
      <div className="ph-mode" role="group" aria-label="Tipo de plano">
        <button type="button" aria-pressed={view === "2d"} onClick={() => onMode("2d")}>
          2D
        </button>
        <button type="button" aria-pressed={view === "3d"} disabled={!floor.plan3d} onClick={() => onMode("3d")}>
          3D
        </button>
      </div>
      <label className="ph-search">
        <span className="sr-only">Buscar unidad</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar 401 o LC01"
          autoComplete="off"
        />
      </label>
      <button
        className="ph-plan"
        type="button"
        onClick={() => onOpenPlan({ src: plan, caption: floor.label, alt: `Plano ${floor.label}` })}
      >
        <img className={view === "3d" ? "is-3d" : "is-2d"} data-testid="wayra-plan" src={plan} alt={`Plano ${floor.label}`} />
      </button>
      <div className="ph-levels" role="tablist" aria-label="Pisos">
        {wayraFloors.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === floor.id}
            onClick={() => onFloor(item.id)}
          >
            {item.short === "SS" ? "SS" : item.short}
          </button>
        ))}
      </div>
      {!floor.plan3d ? <p className="ph-note">Subsuelo solo en 2D. Cocheras, sin unidades.</p> : null}
      {elsewhere.length > 0 ? (
        <p className="ph-elsewhere">
          {elsewhere.map((unit) => (
            <button key={unit.id} type="button" className="ph-unit-pill" onClick={() => onFloor(floorForPiso(unit.piso).id)}>
              {unit.id} · {floorLabel(unit.piso)}
            </button>
          ))}
        </p>
      ) : null}
      <div className="ph-unit-row">
        {visible.map((unit) => (
          <button
            key={unit.id}
            type="button"
            className={unit.id === selectedId ? "ph-unit-pill is-on" : "ph-unit-pill"}
            data-estado={unit.estado ?? "neutro"}
            data-testid={`wayra-unit-${unit.id}`}
            onClick={() => onOpenUnit(unit.id)}
          >
            {unit.id}
            <small>{tipologiaLabel(unit.tipologia)}</small>
            {showAvailabilityColors && unit.estado ? <small>{unit.estado}</small> : null}
          </button>
        ))}
      </div>
    </section>
  )
}

function matches(unit: WayraUnit, q: string) {
  return unit.id.toLowerCase().includes(q) || tipologiaLabel(unit.tipologia).toLowerCase().includes(q)
}
