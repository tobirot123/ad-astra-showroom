import raw from "./unit-plans.json"

export type PlanPoint = { x: number; y: number }

export type UnitPlan = {
  plan2d: string
  /** Shared typology plate. Null for shops and parking, which only have a 2D plan. */
  plan3d: string | null
  /** Typology code from the sales set, for example T58. */
  tipologia?: string
  /** Position on the full floor plate. Verified units use `floorMarker`; the rest use `floorMarkerApprox`. */
  floorMarker: PlanPoint
  /** Unused for the typology plates. Kept so older saved plans still parse. */
  markerInPlan3d: PlanPoint | null
}

const plans = raw as Record<string, UnitPlan>

export function unitPlan(id: string) {
  return plans[id] ?? null
}
