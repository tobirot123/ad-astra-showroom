"use client"

import { useMemo, useState } from "react"
import type { GalleryItem } from "@/lib/wayra/media"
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
  onBack,
}: {
  floorId: string
  mode: "2d" | "3d"
  selectedId: string | null
  onFloor: (id: string) => void
  onMode: (mode: "2d" | "3d") => void
  onOpenUnit: (id: string) => void
  onOpenPlan: (item: GalleryItem) => void
  onBack: () => void
}) {
  const [query, setQuery] = useState("")
  const floor = floorById(floorId)
  const view = mode === "3d" && floor.plan3d ? "3d" : "2d"
  const plan = view === "3d" && floor.plan3d ? floor.plan3d : floor.plan2d
  const units = unitsOnFloor(floor.piso)
  const q = query.trim().toLowerCase()

  const visible = useMemo(() => {
    if (!q) return units
    return units.filter((unit) => matches(unit, q))
  }, [units, q])

  const elsewhere = useMemo(() => {
    if (!q) return []
    return wayraUnits.filter((unit) => unit.piso !== floor.piso && matches(unit, q)).slice(0, 8)
  }, [q, floor.piso])

  const noun = floor.piso === "PB" ? "locales" : "unidades"

  return (
    <section className="wy-panel wy-panel-light" data-testid="wayra-plantas" aria-label="Plantas">
      <div className="wy-panel-head">
        <button className="wy-back" type="button" onClick={onBack}>
          ← Edificio
        </button>
        <div>
          <h2>Plantas</h2>
          <p className="wy-lede">Elegí el piso y tocá una unidad para ver la ficha. Los planos no tienen números.</p>
        </div>
      </div>

      <div className="wy-floor-row">
        <div className="wy-floors" role="tablist" aria-label="Pisos">
          {wayraFloors.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === floor.id}
              className={item.id === floor.id ? "wy-floor is-on" : "wy-floor"}
              onClick={() => onFloor(item.id)}
            >
              {item.short === "SS" ? "Subsuelo" : item.short === "PB" ? "PB" : item.short}
            </button>
          ))}
        </div>
        <div className="wy-mode" role="group" aria-label="Tipo de plano">
          <button type="button" aria-pressed={view === "2d"} className={view === "2d" ? "is-on" : ""} onClick={() => onMode("2d")}>
            2D
          </button>
          <button
            type="button"
            aria-pressed={view === "3d"}
            className={view === "3d" ? "is-on" : ""}
            disabled={!floor.plan3d}
            onClick={() => onMode("3d")}
          >
            3D
          </button>
        </div>
      </div>

      <label className="wy-search">
        <span className="sr-only">Buscar unidad</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar 401 o LC01"
          inputMode="search"
          autoComplete="off"
        />
      </label>

      <button
        className={view === "3d" ? "wy-plan-wrap is-3d" : "wy-plan-wrap is-2d"}
        type="button"
        onClick={() => onOpenPlan({ src: plan, caption: `${floor.label} · ${view.toUpperCase()}`, alt: `Plano ${floor.label}` })}
      >
        <img
          className={view === "3d" ? "wy-plan wy-plan-3d" : "wy-plan wy-plan-2d"}
          src={plan}
          alt={`Plano ${floor.label}`}
          data-testid="wayra-plan"
        />
      </button>
      {!floor.plan3d ? <p className="wy-plan-note">El subsuelo está solo en plano 2D. Son las cocheras.</p> : null}

      <div className="wy-units-head">
        <h3>{floor.label}</h3>
        <p>{floor.piso ? `${visible.length} ${noun}` : "Sin unidades en venta"}</p>
      </div>

      {floor.piso && visible.length === 0 ? <p className="wy-plan-note">No hay unidades con esa búsqueda en este piso.</p> : null}

      {elsewhere.length > 0 ? (
        <div className="wy-elsewhere">
          {elsewhere.map((unit) => (
            <button key={unit.id} type="button" onClick={() => onFloor(floorForPiso(unit.piso).id)}>
              {unit.id} está en {floorLabel(unit.piso)}
            </button>
          ))}
        </div>
      ) : null}

      <div className="wy-units">
        {visible.map((unit) => (
          <button
            key={unit.id}
            type="button"
            className={unit.id === selectedId ? "wy-unit is-on" : "wy-unit"}
            data-estado={unit.estado ?? "neutro"}
            data-testid={`wayra-unit-${unit.id}`}
            onClick={() => onOpenUnit(unit.id)}
          >
            <b>{unit.id}</b>
            <small>{tipologiaLabel(unit.tipologia)}</small>
            <span>{formatM2(unit.total)} m²</span>
            {showAvailabilityColors && unit.estado ? <em>{unit.estado}</em> : null}
          </button>
        ))}
      </div>
    </section>
  )
}

function matches(unit: WayraUnit, q: string) {
  return (
    unit.id.toLowerCase().includes(q) ||
    tipologiaLabel(unit.tipologia).toLowerCase().includes(q) ||
    unit.tipologia.toLowerCase().includes(q)
  )
}
