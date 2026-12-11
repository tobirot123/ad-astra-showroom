import raw from "./unit-plans.json"

export type PlanPoint = { x: number; y: number }

export type UnitPlan = {
  plan2d: string
  plan3d: string
  /** Position on the full floor plate. Verified units use `floorMarker`; the rest use `floorMarkerApprox`. */
  floorMarker: PlanPoint
  /** Position inside the cropped 3D plan. Null when the manifest only has an estimate. */
  markerInPlan3d: PlanPoint | null
}

const plans = raw as Record<string, UnitPlan>

export function unitPlan(id: string) {
  return plans[id] ?? null
}
