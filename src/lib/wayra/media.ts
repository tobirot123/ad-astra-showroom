export const STOPS = [0, 120, 240] as const
export type Stop = (typeof STOPS)[number]

export type ClipId =
  | "0-to-120"
  | "120-to-0"
  | "120-to-240"
  | "240-to-120"
  | "240-to-0"
  | "0-to-240"

export type HoldRef =
  | { kind: "intro"; edge: "first" | "last" }
  | { kind: "clip"; clip: ClipId; edge: "first" | "last" }
  | { kind: "vuelo"; edge: "first" | "last" }

/**
 * Right goes 0 → 120 → 240 → 0.
 * Left goes 0 → 240 → 120 → 0.
 * Each hop has its own clip. After it ends, hold THAT clip's *-last.webp.
 * Do not swap in spin/still-*.webp: 0° and 240° stills are a wider frame
 * than the 16:9 clips (and 2 px taller than the 1070-tall clips).
 */
export const RIGHT: Record<Stop, { clip: ClipId; to: Stop }> = {
  0: { clip: "0-to-120", to: 120 },
  120: { clip: "120-to-240", to: 240 },
  240: { clip: "240-to-0", to: 0 },
}

export const LEFT: Record<Stop, { clip: ClipId; to: Stop }> = {
  0: { clip: "0-to-240", to: 240 },
  120: { clip: "120-to-0", to: 0 },
  240: { clip: "240-to-120", to: 120 },
}

export const MOBILE_MQ = "(max-width: 800px)"

export function isMobileNow() {
  return typeof window !== "undefined" && window.matchMedia(MOBILE_MQ).matches
}

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

export function holdUrl(ref: HoldRef, mobile: boolean) {
  const size = mobile ? "-1280" : ""
  if (ref.kind === "intro") return `/wayra/intro/intro${size}-${ref.edge}.webp`
  if (ref.kind === "vuelo") return `/wayra/top/vuelo-al-top${size}-${ref.edge}.webp`
  return `/wayra/spin/clip-${ref.clip}${size}-${ref.edge}.webp`
}

export function clipMp4(clip: ClipId, mobile: boolean) {
  return `/wayra/spin/clip-${clip}${mobile ? "-1280" : ""}.mp4`
}

export function introMp4(mobile: boolean) {
  return `/wayra/intro/intro${mobile ? "-1280" : ""}.mp4`
}

export function vueloMp4(mobile: boolean) {
  return `/wayra/top/vuelo-al-top${mobile ? "-1280" : ""}.mp4`
}

export type GalleryId = "exteriores" | "amenidades" | "unidades"

export type GalleryItem = { src: string; caption: string; alt: string }

export const galleries: Record<GalleryId, { title: string; lede: string; items: GalleryItem[] }> = {
  exteriores: {
    title: "Exteriores",
    lede: "El boulevard, la fachada y el río.",
    items: [
      { src: "/wayra/exteriores/01-aerial.webp", caption: "Vista aérea", alt: "Vista aérea de Wayra Boulevard" },
      { src: "/wayra/exteriores/02-terrace-bay.webp", caption: "Terraza al río", alt: "Terraza mirando al río" },
      { src: "/wayra/exteriores/03-boulevard.webp", caption: "Boulevard", alt: "Boulevard y locales" },
      { src: "/wayra/exteriores/04-boulevard.webp", caption: "Boulevard", alt: "Boulevard comercial" },
      { src: "/wayra/exteriores/05-boulevard.webp", caption: "Boulevard", alt: "Recorrido del boulevard" },
      { src: "/wayra/exteriores/06-street-facade.webp", caption: "Fachada", alt: "Fachada sobre la calle" },
      { src: "/wayra/exteriores/07-dusk-portal.webp", caption: "Portal al atardecer", alt: "Portal del edificio al atardecer" },
      { src: "/wayra/exteriores/08-aerial.webp", caption: "Vista aérea", alt: "Otra vista aérea del conjunto" },
    ],
  },
  amenidades: {
    title: "Amenidades",
    lede: "Hall, parrillero, gym, pileta, SUM y cava.",
    items: [
      { src: "/wayra/amenidades/01-hall-1.webp", caption: "Hall", alt: "Hall de acceso" },
      { src: "/wayra/amenidades/02-hall-2.webp", caption: "Hall", alt: "Hall" },
      { src: "/wayra/amenidades/03-parrillero.webp", caption: "Parrillero", alt: "Parrillero" },
      { src: "/wayra/amenidades/04-gym-1.webp", caption: "Gym", alt: "Gym" },
      { src: "/wayra/amenidades/05-gym-2.webp", caption: "Gym", alt: "Gym, otra vista" },
      { src: "/wayra/amenidades/06-pileta.webp", caption: "Pileta", alt: "Pileta" },
      { src: "/wayra/amenidades/07-sum.webp", caption: "SUM", alt: "Salón de usos múltiples" },
      { src: "/wayra/amenidades/08-sum-2.webp", caption: "SUM", alt: "SUM, otra vista" },
      { src: "/wayra/amenidades/09-rooftop-quincho.webp", caption: "Quincho en azotea", alt: "Quincho en la azotea" },
      { src: "/wayra/unidades/cava.webp", caption: "Cava", alt: "Cava" },
    ],
  },
  unidades: {
    title: "Unidades",
    lede: "Ambientaciones de las unidades. Todavía no están asignadas a un número. La U_07 no vino en el material: hasta que la reemplacen, usa el living de U_06.",
    items: [
      { src: "/wayra/unidades/u-01.webp", caption: "U_01", alt: "Ambientación U_01" },
      { src: "/wayra/unidades/u-02.webp", caption: "U_02", alt: "Ambientación U_02" },
      { src: "/wayra/unidades/u-03.webp", caption: "U_03", alt: "Ambientación U_03" },
      { src: "/wayra/unidades/u-04.webp", caption: "U_04", alt: "Ambientación U_04" },
      { src: "/wayra/unidades/u-05.webp", caption: "U_05", alt: "Ambientación U_05" },
      { src: "/wayra/unidades/u-06.webp", caption: "U_06", alt: "Ambientación U_06" },
      {
        src: "/wayra/unidades/u-07.webp",
        caption: "U_07 · provisorio",
        alt: "U_07 provisoria: mismo living que U_06, a reemplazar",
      },
      { src: "/wayra/unidades/u-08.webp", caption: "U_08", alt: "Ambientación U_08" },
      { src: "/wayra/unidades/u-09.webp", caption: "U_09", alt: "Ambientación U_09" },
      { src: "/wayra/unidades/u-10.webp", caption: "U_10", alt: "Ambientación U_10" },
    ],
  },
}
