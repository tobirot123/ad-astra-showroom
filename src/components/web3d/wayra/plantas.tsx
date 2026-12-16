"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Chevron } from "./icons"
import { useCatalog } from "@/lib/catalog/context"
import { hotspotsFor } from "@/lib/wayra/hotspots"
import {
  floorById,
  floorLabel,
  formatM2,
  formatUsd,
  showAvailabilityColors,
  showPrices,
  statusLabel,
  tipologiaLabel,
  unitsOnFloor,
  wayraFloors,
  wayraUnitsById,
  type WayraUnit,
} from "@/lib/wayra/units"

const MIN_SCALE = 1
const MAX_SCALE = 2.2

export function Plantas({
  floorId,
  selectedId,
  onFloor,
  onOpenUnit,
}: {
  floorId: string
  selectedId: string | null
  onFloor: (id: string) => void
  onOpenUnit: (id: string) => void
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; ox: number; oy: number } | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [scale, setScale] = useState(1.12)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const floor = floorById(floorId)
  const plan = floor.plan3d ?? floor.plan2d
  const units = unitsOnFloor(floor.piso)
  const spots = useMemo(
    () => (floor.plan3d ? hotspotsFor(floor.piso ?? "", units.map((unit) => unit.id)) : []),
    [floor.plan3d, floor.piso, units],
  )

  useEffect(() => {
    setPicked(null)
    setScale(floor.plan3d ? 1.12 : 1.05)
    setPan({ x: 0, y: 0 })
  }, [floor.id, floor.plan3d])

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * (event.deltaY < 0 ? 1.08 : 0.92)))
      setScale(next)
    }
    frame.addEventListener("wheel", onWheel, { passive: false })
    return () => frame.removeEventListener("wheel", onWheel)
  }, [scale])

  const chip = floor.piso ? `Planta ${floor.short === "PB" ? "baja" : floor.short}` : "Planta SS"
  const catalog = useCatalog()
  const colorsOn = catalog?.showAvailabilityColors ?? showAvailabilityColors

  return (
    <section
      className={floor.plan3d ? "ph-stage is-studio" : "ph-stage is-paper"}
      data-testid="wayra-plantas"
      data-floor={floor.id}
      aria-label="Plantas"
    >
      <p className="ph-floatchip">{chip}</p>

      <div
        ref={frameRef}
        className={collapsed ? "ph-plate-frame is-wide" : "ph-plate-frame"}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          if ((event.target as HTMLElement).closest("button, a")) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: pan.x, oy: pan.y }
        }}
        onPointerMove={(event) => {
          const current = drag.current
          if (!current || current.id !== event.pointerId) return
          setPan({
            x: current.ox + (event.clientX - current.x),
            y: current.oy + (event.clientY - current.y),
          })
        }}
        onPointerUp={() => {
          drag.current = null
        }}
      >
        <div className="ph-plate" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})` }}>
          <img data-testid="wayra-plan" src={plan} alt={`Plano ${floor.label}`} draggable={false} />
          {spots.map((spot) => {
            const unit = wayraUnitsById[spot.id]
            const open = picked === spot.id
            return (
              <div key={spot.id} className="ph-spot-wrap" style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
                <button
                  type="button"
                  className={["ph-spot", selectedId === spot.id || open ? "is-on" : "", colorsOn ? `is-${catalog?.units[spot.id]?.estado ?? wayraUnitsById[spot.id]?.estado ?? "disponible"}` : ""].filter(Boolean).join(" ")}
                  data-estado={colorsOn ? (catalog?.units[spot.id]?.estado ?? "disponible") : undefined}
                  data-testid={`wayra-unit-${spot.id}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    setPicked((current) => (current === spot.id ? null : spot.id))
                  }}
                >
                  {spot.id}
                </button>
                {open && unit ? (
                  <UnitEnter unit={unit} above={spot.y > 58} onEnter={() => onOpenUnit(unit.id)} />
                ) : null}
              </div>
            )
          })}
        </div>
      </div>

      <div className={collapsed ? "ph-levels is-collapsed" : "ph-levels"} role="tablist" aria-label="Pisos">
        <button
          className="ph-levels-collapse"
          type="button"
          aria-label={collapsed ? "Mostrar pisos" : "Ocultar pisos"}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((value) => !value)}
        >
          <Chevron dir={collapsed ? "left" : "right"} />
        </button>
        <div className="ph-levels-list">
          {[...wayraFloors].reverse().map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === floor.id}
              onClick={() => onFloor(item.id)}
            >
              {item.short}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function UnitEnter({ unit, above, onEnter }: { unit: WayraUnit; above: boolean; onEnter: () => void }) {
  const catalog = useCatalog()
  const colorsOn = catalog?.showAvailabilityColors ?? showAvailabilityColors
  const pricesOn = catalog?.showPrices ?? showPrices
  const row = catalog?.units[unit.id]
  const estado = row?.estado ?? unit.estado
  const label = statusLabel(estado ?? "")
  const precio = pricesOn && row?.mostrarPrecio !== false ? row?.precioUsd ?? unit.precioUsd : null
  return (
    <div className={above ? "ph-pop is-above" : "ph-pop"} role="dialog" aria-label={unit.id}>
      <strong>{unit.id}</strong>
      <span>
        {tipologiaLabel(unit.tipologia)} · {floorLabel(unit.piso)}
      </span>
      <span>{formatM2(unit.total)} m²</span>
      {colorsOn && label ? <span data-testid={`wayra-status-${unit.id}`}>{label}</span> : null}
      {precio != null ? <span data-testid={`wayra-floor-price-${unit.id}`}>{formatUsd(precio)}</span> : null}
      <button className="ph-bronze" type="button" data-testid={`wayra-ingresar-${unit.id}`} onClick={onEnter}>
        Ingresar
      </button>
    </div>
  )
}
