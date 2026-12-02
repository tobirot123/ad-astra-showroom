"use client"

import { useMemo, useState } from "react"
import type { GalleryItem } from "@/lib/wayra/media"
import { hotspotsFor } from "@/lib/wayra/hotspots"
import {
  floorById,
  floorForPiso,
  floorLabel,
  formatM2,
  showAvailabilityColors,
  tipologiaLabel,
  unitsOnFloor,
  wayraFloors,
  wayraUnits,
  wayraUnitsById,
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
  const [picked, setPicked] = useState<string | null>(null)
  const floor = floorById(floorId)
  const view = mode === "3d" && floor.plan3d ? "3d" : "2d"
  const plan = view === "3d" && floor.plan3d ? floor.plan3d : floor.plan2d
  const units = unitsOnFloor(floor.piso)
  const q = query.trim().toLowerCase()
  const visible = useMemo(() => (q ? units.filter((unit) => matches(unit, q)) : units), [units, q])
  const spots = useMemo(() => (view === "3d" ? hotspotsFor(floor.piso ?? "", visible.map((unit) => unit.id)) : []), [view, floor.piso, visible])
  const elsewhere = useMemo(() => {
    if (!q) return []
    return wayraUnits.filter((unit) => unit.piso !== floor.piso && matches(unit, q)).slice(0, 4)
  }, [q, floor.piso])
  return (
    <section className="ph-stage" data-testid="wayra-plantas" aria-label="Plantas">
      <p className="ph-floatchip">{floor.piso ? `Planta ${floor.short === "PB" ? "baja" : floor.short}` : "Subsuelo"}</p>
      <div className="ph-mode" role="group" aria-label="Tipo de plano">
        <button type="button" aria-pressed={view === "3d"} disabled={!floor.plan3d} onClick={() => onMode("3d")}>
          3D
        </button>
        <button type="button" aria-pressed={view === "2d"} onClick={() => onMode("2d")}>
          2D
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

      <div className="ph-plate-frame">
        <div className="ph-plate">
          <button
            className="ph-plate-zoom"
            type="button"
            aria-label={`Ampliar ${floor.label}`}
            onClick={() => onOpenPlan({ src: plan, caption: `${floor.label} · ${view.toUpperCase()}`, alt: `Plano ${floor.label}` })}
          >
            <img className={view === "3d" ? "is-3d" : "is-2d"} data-testid="wayra-plan" src={plan} alt={`Plano ${floor.label}`} />
          </button>
          {spots.map((spot) => {
            const unit = wayraUnitsById[spot.id]
            const open = picked === spot.id
            return (
              <div key={spot.id} className="ph-spot-wrap" style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
                <button
                  type="button"
                  className={selectedId === spot.id ? "ph-spot is-on" : "ph-spot"}
                  data-testid={`wayra-unit-${spot.id}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    setPicked((current) => (current === spot.id ? null : spot.id))
                  }}
                >
                  {spot.id}
                </button>
                {open && unit ? <UnitEnter unit={unit} onEnter={() => onOpenUnit(unit.id)} /> : null}
              </div>
            )
          })}
        </div>
      </div>

      <div className="ph-levels" role="tablist" aria-label="Pisos">
        {[...wayraFloors].reverse().map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={item.id === floor.id} onClick={() => { setPicked(null); onFloor(item.id) }}>
            {item.short}
          </button>
        ))}
      </div>

      {!floor.plan3d ? <p className="ph-note">El subsuelo está solo en 2D.</p> : null}
      {elsewhere.length > 0 ? (
        <div className="ph-elsewhere">
          {elsewhere.map((unit) => (
            <button key={unit.id} type="button" className="ph-unit-pill" onClick={() => onFloor(floorForPiso(unit.piso).id)}>
              {unit.id} · {floorLabel(unit.piso)}
            </button>
          ))}
        </div>
      ) : null}

      {visible.length > 0 ? (
        <div className={view === "3d" ? "ph-unit-row ph-unit-row-mobile" : "ph-unit-row"}>
          {visible.map((unit) => (
            <button
              key={unit.id}
              type="button"
              className="ph-unit-pill"
              data-testid={view === "3d" ? undefined : `wayra-unit-${unit.id}`}
              onClick={() => onOpenUnit(unit.id)}
            >
              Ingresar {unit.id}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  )
}

function UnitEnter({ unit, onEnter }: { unit: WayraUnit; onEnter: () => void }) {
  return (
    <div className="ph-pop" role="dialog" aria-label={unit.id}>
      <strong>{unit.id}</strong>
      <span>{tipologiaLabel(unit.tipologia)}</span>
      <span>{formatM2(unit.total)} m²</span>
      {showAvailabilityColors && unit.estado ? <span>{unit.estado}</span> : null}
      <button className="ph-bronze" type="button" data-testid={`wayra-ingresar-${unit.id}`} onClick={onEnter}>
        Ingresar
      </button>
    </div>
  )
}

function matches(unit: WayraUnit, q: string) {
  return unit.id.toLowerCase().includes(q) || tipologiaLabel(unit.tipologia).toLowerCase().includes(q)
}
