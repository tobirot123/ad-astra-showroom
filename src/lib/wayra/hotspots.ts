export type Hotspot = { id: string; x: number; y: number }

function row(ids: string[], y: number, x0: number, x1: number): Hotspot[] {
  if (ids.length === 0) return []
  return ids.map((id, index) => ({
    id,
    x: x0 + ((x1 - x0) * (index + 0.5)) / ids.length,
    y,
  }))
}

function take(ids: string[], count: number) {
  return [ids.slice(0, count), ids.slice(count)] as const
}

/** Approximate bays on the two residential wings of the 3D plate (floors 1–5). */
function wings(ids: string[]): Hotspot[] {
  const leftCount = Math.round(ids.length * 0.54)
  const [left, right] = take(ids, leftCount)
  const [leftTop, leftBottom] = take(left, Math.ceil(left.length / 2))
  const [rightTop, rightBottom] = take(right, Math.ceil(right.length / 2))
  return [
    ...row(leftTop, 27, 6, 40),
    ...row(leftBottom, 57, 8, 40),
    ...row(rightTop, 46, 58, 92),
    ...row(rightBottom, 60, 58, 90),
  ]
}

const PB: Hotspot[] = [
  { id: "LC01", x: 18, y: 32 },
  { id: "LC02", x: 32, y: 30 },
  { id: "LC03", x: 46, y: 29 },
  { id: "LC04", x: 64, y: 34 },
  { id: "LC05", x: 78, y: 40 },
  { id: "LC06", x: 90, y: 44 },
  { id: "LC07", x: 22, y: 64 },
]

/** Floor 6: the left wing is terrace. The apartments sit on the lower bar and the right cluster. */
function piso6(ids: string[]): Hotspot[] {
  return row(ids, 54, 20, 94)
}

export function hotspotsFor(piso: string, ids: string[]): Hotspot[] {
  if (piso === "PB") return PB.filter((spot) => ids.includes(spot.id))
  if (piso === "6") return piso6(ids)
  if (!piso || piso === "SS") return []
  return wings(ids)
}
