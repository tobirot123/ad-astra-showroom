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

/**
 * Floors 1–5 share the same plate: a left bar on two levels and a right
 * block. Coordinates are percentages of the 2400×1340 plate, sitting on
 * the built area rather than the studio margin.
 */
function residential(ids: string[]): Hotspot[] {
  const leftCount = Math.round(ids.length * 0.54)
  const [left, right] = take(ids, leftCount)
  const [leftTop, leftBottom] = take(left, Math.ceil(left.length / 2))
  const [rightTop, rightBottom] = take(right, Math.ceil(right.length / 2))
  return [
    ...row(leftTop, 30, 8, 42),
    ...row(leftBottom, 60, 12, 46),
    ...row(rightTop, 43, 60, 90),
    ...row(rightBottom, 56, 62, 92),
  ]
}

const PB: Hotspot[] = [
  { id: "LC01", x: 16, y: 36 },
  { id: "LC02", x: 28, y: 34 },
  { id: "LC03", x: 40, y: 33 },
  { id: "LC04", x: 58, y: 36 },
  { id: "LC05", x: 74, y: 40 },
  { id: "LC06", x: 88, y: 44 },
  { id: "LC07", x: 18, y: 62 },
]

/** Floor 6: the upper-left wing is terrace. Apartments sit on the lower bar and the right cluster. */
function piso6(ids: string[]): Hotspot[] {
  const [bar, cluster] = take(ids, Math.ceil(ids.length * 0.62))
  return [...row(bar, 58, 16, 68), ...row(cluster, 46, 70, 90)]
}

export function hotspotsFor(piso: string, ids: string[]): Hotspot[] {
  if (piso === "PB") return PB.filter((spot) => ids.includes(spot.id))
  if (piso === "6") return piso6(ids)
  if (!piso || piso === "SS") return []
  return residential(ids)
}
