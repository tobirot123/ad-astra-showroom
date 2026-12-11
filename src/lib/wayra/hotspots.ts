import { unitPlan } from "./unit-plans"

export type Hotspot = { id: string; x: number; y: number }

/** Percent positions on the full 3D floor plate, from the unit-plan manifest. */
export function hotspotsFor(_piso: string, ids: string[]): Hotspot[] {
  const spots: Hotspot[] = []
  for (const id of ids) {
    const plan = unitPlan(id)
    if (!plan) continue
    spots.push({ id, x: plan.floorMarker.x, y: plan.floorMarker.y })
  }
  return spots
}
