import type { Stop } from "@/lib/wayra/media"

/** Percent of the 16:9 spin frame. The marker layer uses the same cover crop as the photo. */
export type FramePoint = readonly [number, number]

export type ExteriorHotspot = {
  /** Building silhouette for this stop. Hovering it reveals the Ingresar card. */
  points: readonly FramePoint[]
  /** Black dot, on the building. The card hangs under it. */
  anchor: FramePoint
}

/**
 * Rest frames of the exterior spin. The building moves between 0°, 120° and 240°,
 * so the hotspot and the dot move with it. While a clip is playing the marker hides.
 */
export const EXTERIOR_HOTSPOTS: Record<Stop, ExteriorHotspot> = {
  0: {
    anchor: [42, 38],
    points: [
      [8, 49],
      [16, 41],
      [24, 33],
      [38, 31],
      [52, 23],
      [68, 17],
      [78, 16],
      [84, 31],
      [80, 47],
      [68, 54],
      [50, 51],
      [36, 60],
      [24, 74],
      [10, 73],
    ],
  },
  120: {
    anchor: [34, 32],
    points: [
      [16, 20],
      [26, 14],
      [42, 24],
      [54, 32],
      [70, 40],
      [78, 50],
      [76, 73],
      [58, 78],
      [48, 64],
      [36, 54],
      [18, 50],
      [15, 28],
    ],
  },
  240: {
    anchor: [54, 48],
    points: [
      [44, 33],
      [60, 32],
      [68, 42],
      [67, 74],
      [44, 82],
      [32, 74],
      [22, 62],
      [34, 54],
      [42, 44],
    ],
  },
}

export function exteriorHotspot(stop: Stop) {
  return EXTERIOR_HOTSPOTS[stop]
}
