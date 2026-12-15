"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import "@/app/wayra.css"
import {
  LEFT,
  RIGHT,
  STOPS,
  clipMp4,
  galleries,
  holdUrl,
  introMp4,
  isMobileNow,
  prefersReducedMotion,
  vueloMp4,
  type ClipId,
  type GalleryId,
  type GalleryItem,
  type HoldRef,
  type Stop,
} from "@/lib/wayra/media"
import { ViewQr } from "@/components/web3d/view-qr"
import {
  coverQuery,
  defaultFormat,
  wayraPath,
  wayraUrl,
  type WayraFormat,
  type WayraQuery,
} from "@/lib/wayra/links"
import { useCatalog } from "@/lib/catalog/context"
import { floorForPiso, showAvailabilityColors, WAYRA_INSTAGRAM, wayraUnitsById, whatsappProjectLink } from "@/lib/wayra/units"
import { ContactPanel } from "./contact-panel"
import { Gallery } from "./gallery"
import {
  BackIcon,
  Chevron,
  CloseIcon,
  FullIcon,
  GridIcon,
  ImageIcon,
  InstagramIcon,
  MenuGlyph,
  MenuIcon,
  PinIcon,
  WhatsIcon,
  toggleFullscreen,
} from "./icons"
import { Lightbox } from "./lightbox"
import { LocationMap } from "./location-map"
import { ExteriorMarker } from "@/components/web3d/exterior-marker"
import { exteriorHotspot } from "@/lib/wayra/exterior-hotspot"
import { MediaStage, type MediaHandle } from "./media-stage"
import { Plantas } from "./plantas"
import { UnitView } from "./unit-view"

type Scene =
  | { name: "spin" }
  | { name: "top" }
  | { name: "gallery"; id: GalleryId }
  | { name: "plantas" }
  | { name: "ubicacion" }
  | { name: "contacto" }

type LightState = { items: GalleryItem[]; index: number }

const MENU: { id: string; label: string; scene: Scene }[] = [
  { id: "intro", label: "Intro", scene: { name: "spin" } },
  { id: "edificio", label: "El edificio", scene: { name: "spin" } },
  { id: "plantas", label: "Plantas", scene: { name: "plantas" } },
  { id: "galeria", label: "Galería", scene: { name: "gallery", id: "exteriores" } },
  { id: "amenities", label: "Amenities", scene: { name: "gallery", id: "amenities" } },
  { id: "ubicacion", label: "Ubicación", scene: { name: "ubicacion" } },
  { id: "contacto", label: "Contacto", scene: { name: "contacto" } },
]

function sceneOf(view: WayraQuery): Scene {
  if (view.unit || view.scene === "plantas") return { name: "plantas" }
  if (view.scene === "top") return { name: "top" }
  if (view.scene === "galeria") return { name: "gallery", id: "exteriores" }
  if (view.scene === "amenities") return { name: "gallery", id: "amenities" }
  if (view.scene === "ubicacion") return { name: "ubicacion" }
  if (view.scene === "contacto") return { name: "contacto" }
  return { name: "spin" }
}

function holdOf(view: WayraQuery): HoldRef {
  if (view.cover) return { kind: "intro", edge: "first" }
  if (view.scene === "top") return { kind: "vuelo", edge: "last" }
  if (view.scene === "spin" && view.stop === 120) return { kind: "clip", clip: "0-to-120", edge: "last" }
  if (view.scene === "spin" && view.stop === 240) return { kind: "clip", clip: "120-to-240", edge: "last" }
  return { kind: "intro", edge: "last" }
}

function queryOf(input: {
  phase: "cover" | "intro" | "room"
  revealed: boolean
  scene: Scene
  stop: Stop
  floorId: string
  unit: string | null
  format: WayraFormat
}): WayraQuery {
  if (input.phase !== "room" || !input.revealed) return coverQuery()
  const base = { cover: false as const, stop: input.stop, floorId: input.floorId, format: input.format }
  if (input.unit) return { ...base, scene: "plantas", unit: input.unit }
  if (input.scene.name === "spin") return { ...base, scene: "spin", unit: null }
  if (input.scene.name === "top") return { ...base, scene: "top", unit: null }
  if (input.scene.name === "gallery") return { ...base, scene: input.scene.id === "amenities" ? "amenities" : "galeria", unit: null }
  if (input.scene.name === "plantas") return { ...base, scene: "plantas", unit: null }
  if (input.scene.name === "ubicacion") return { ...base, scene: "ubicacion", unit: null }
  return { ...base, scene: "contacto", unit: null }
}

export function WayraApp({ initial }: { initial?: WayraQuery }) {
  const start = initial ?? coverQuery()
  const opening = !start.cover
  const startHold = holdOf(start)
  const stageRef = useRef<MediaHandle>(null)
  const lockRef = useRef(false)
  const spinHoldRef = useRef<HoldRef>(start.scene === "spin" && opening ? startHold : { kind: "intro", edge: "last" })
  const holdRef = useRef<HoldRef>(startHold)
  const stopRef = useRef<Stop>(start.stop)
  const swipeRef = useRef<{ x: number; y: number; dragged: boolean } | null>(null)
  const introWarmRef = useRef<HTMLVideoElement | null>(null)
  const pendingScene = useRef<Scene | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  const [phase, setPhase] = useState<"cover" | "intro" | "room">(opening ? "room" : "cover")
  const [revealed, setRevealed] = useState(opening)
  const [scene, setScene] = useState<Scene>(sceneOf(start))
  const [stop, setStop] = useState<Stop>(start.stop)
  const [hold, setHold] = useState<HoldRef>(holdRef.current)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState(!opening)
  const [floorId, setFloorId] = useState(start.floorId)
  const [activeUnit, setActiveUnit] = useState<string | null>(start.unit)
  const [format, setFormat] = useState<WayraFormat>(start.unit ? start.format : defaultFormat(start.unit ?? "101"))
  const [lightbox, setLightbox] = useState<LightState | null>(null)
  const [mobile, setMobile] = useState(false)
  const [gestureDrag, setGestureDrag] = useState(false)
  const [warm, setWarm] = useState<string[]>([])

  const backToRef = useRef<Scene>({ name: "spin" })
  const sceneRef = useRef(scene)
  const phaseRef = useRef(phase)
  const busyRef = useRef(busy)
  const lightRef = useRef(lightbox)
  const unitRef = useRef(activeUnit)
  sceneRef.current = scene
  phaseRef.current = phase
  busyRef.current = busy
  lightRef.current = lightbox
  unitRef.current = activeUnit

  function remember(ref: HoldRef) {
    holdRef.current = ref
    setHold(ref)
  }

  function parkSpin(ref: HoldRef, next: Stop) {
    spinHoldRef.current = ref
    holdRef.current = ref
    stopRef.current = next
    setHold(ref)
    setStop(next)
  }

  useEffect(() => {
    const media = window.matchMedia("(max-width: 800px)")
    const apply = () => setMobile(media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    void stageRef.current?.show(holdUrl(holdRef.current, isMobileNow()))
    // The first frame is chosen from the URL. One shot, before the visitor moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const view = queryOf({ phase, revealed, scene, stop, floorId, unit: activeUnit, format })
    const next = wayraPath(view)
    const current = window.location.pathname + window.location.search
    if (current !== next) window.history.replaceState(null, "", next)
  }, [phase, revealed, scene, stop, floorId, activeUnit, format])

  useEffect(() => {
    if (busyRef.current || phaseRef.current === "intro") return
    void stageRef.current?.show(holdUrl(holdRef.current, mobile))
  }, [mobile])

  useEffect(() => {
    let dead = false
    const videos: HTMLVideoElement[] = []
    const saveData = Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
    )
    for (const url of warm) {
      if (url.endsWith(".mp4")) {
        if (saveData) continue
        const video = document.createElement("video")
        video.preload = "auto"
        video.muted = true
        video.playsInline = true
        video.src = url
        video.load()
        videos.push(video)
      } else {
        const img = new Image()
        img.src = url
      }
    }
    return () => {
      dead = true
      if (dead) {
        for (const video of videos) {
          video.pause()
          video.removeAttribute("src")
          video.load()
        }
      }
    }
  }, [warm])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const tag = (event.target as HTMLElement | null)?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA") return
      if (event.key === "Escape") {
        if (lightRef.current) {
          setLightbox(null)
          return
        }
        if (unitRef.current) {
          selectUnit(null)
          return
        }
      }
      if (lightRef.current) {
        if (event.key === "ArrowRight") {
          setLightbox((current) =>
            current ? { ...current, index: (current.index + 1) % current.items.length } : current,
          )
        }
        if (event.key === "ArrowLeft") {
          setLightbox((current) =>
            current
              ? { ...current, index: (current.index - 1 + current.items.length) % current.items.length }
              : current,
          )
        }
        return
      }
      if (unitRef.current || phaseRef.current !== "room" || sceneRef.current.name !== "spin") return
      if (event.key === "ArrowRight") void go("right")
      if (event.key === "ArrowLeft") void go("left")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function queueWarm(urls: string[]) {
    setWarm(urls)
  }

  function neighborUrls(from: Stop, narrow: boolean) {
    const left = LEFT[from]
    const right = RIGHT[from]
    const urls = [
      clipMp4(left.clip, narrow),
      clipMp4(right.clip, narrow),
      holdUrl({ kind: "clip", clip: left.clip, edge: "first" }, narrow),
      holdUrl({ kind: "clip", clip: right.clip, edge: "first" }, narrow),
      holdUrl({ kind: "clip", clip: left.clip, edge: "last" }, narrow),
      holdUrl({ kind: "clip", clip: right.clip, edge: "last" }, narrow),
    ]
    if (from === 0) {
      urls.push(
        vueloMp4(narrow),
        holdUrl({ kind: "vuelo", edge: "first" }, narrow),
        holdUrl({ kind: "vuelo", edge: "last" }, narrow),
      )
    }
    return urls
  }

  async function playHop(clip: ClipId, to: Stop) {
    const narrow = isMobileNow()
    const last: HoldRef = { kind: "clip", clip, edge: "last" }
    const stage = stageRef.current
    if (!stage) return
    if (prefersReducedMotion()) {
      await stage.show(holdUrl(last, narrow))
    } else {
      await stage.play({
        src: clipMp4(clip, narrow),
        first: holdUrl({ kind: "clip", clip, edge: "first" }, narrow),
        last: holdUrl(last, narrow),
      })
    }
    parkSpin(last, to)
    queueWarm(neighborUrls(to, narrow))
  }

  async function go(dir: "left" | "right") {
    if (lockRef.current || phaseRef.current !== "room") return
    const hop = dir === "right" ? RIGHT[stopRef.current] : LEFT[stopRef.current]
    lockRef.current = true
    setBusy(true)
    setHint(false)
    try {
      await playHop(hop.clip, hop.to)
    } finally {
      lockRef.current = false
      setBusy(false)
    }
  }

  async function goTo(target: Stop) {
    if (lockRef.current || target === stopRef.current) return
    const from = stopRef.current
    const hop = RIGHT[from].to === target ? RIGHT[from] : LEFT[from]
    lockRef.current = true
    setBusy(true)
    setHint(false)
    try {
      await playHop(hop.clip, hop.to)
    } finally {
      lockRef.current = false
      setBusy(false)
    }
  }

  async function goTop() {
    if (lockRef.current || phaseRef.current !== "room") return
    lockRef.current = true
    setBusy(true)
    setHint(false)
    try {
      if (stopRef.current === 120) await playHop(LEFT[120].clip, 0)
      else if (stopRef.current === 240) await playHop(RIGHT[240].clip, 0)
      const narrow = isMobileNow()
      const first: HoldRef = { kind: "vuelo", edge: "first" }
      const last: HoldRef = { kind: "vuelo", edge: "last" }
      spinHoldRef.current = first
      stopRef.current = 0
      setStop(0)
      const stage = stageRef.current
      if (!stage) return
      if (prefersReducedMotion()) {
        await stage.show(holdUrl(last, narrow))
      } else {
        await stage.play({
          src: vueloMp4(narrow),
          first: holdUrl(first, narrow),
          last: holdUrl(last, narrow),
        })
      }
      remember(last)
      setScene({ name: "top" })
    } finally {
      lockRef.current = false
      setBusy(false)
    }
  }

  async function showSpin() {
    const ref = spinHoldRef.current
    if (holdRef.current.kind === "vuelo" || sceneRef.current.name === "top") {
      await stageRef.current?.show(holdUrl(ref, isMobileNow()))
      remember(ref)
      stopRef.current = 0
      setStop(0)
    }
    setScene({ name: "spin" })
  }

  async function entrar() {
    if (lockRef.current) return
    lockRef.current = true
    setPhase("intro")
    setBusy(true)
    const narrow = isMobileNow()
    const last: HoldRef = { kind: "intro", edge: "last" }
    try {
      const stage = stageRef.current
      if (stage && prefersReducedMotion()) {
        await stage.show(holdUrl(last, narrow))
        setRevealed(true)
      } else if (stage) {
        await stage.play({
          src: introMp4(narrow),
          first: holdUrl({ kind: "intro", edge: "first" }, narrow),
          last: holdUrl(last, narrow),
          onPlaying: () => {
            setRevealed(true)
            queueWarm(neighborUrls(0, narrow))
          },
        })
      }
      parkSpin(last, 0)
      const next = pendingScene.current
      pendingScene.current = null
      setPhase("room")
      setScene(next && next.name !== "spin" ? next : { name: "spin" })
      setRevealed(true)
      queueWarm(neighborUrls(0, narrow))
    } finally {
      lockRef.current = false
      setBusy(false)
    }
  }

  function preloadIntro() {
    if (introWarmRef.current) return
    const video = document.createElement("video")
    video.preload = "auto"
    video.muted = true
    video.playsInline = true
    video.src = introMp4(isMobileNow())
    video.load()
    introWarmRef.current = video
    const first = new Image()
    first.src = holdUrl({ kind: "intro", edge: "first" }, isMobileNow())
    const last = new Image()
    last.src = holdUrl({ kind: "intro", edge: "last" }, isMobileNow())
  }

  function selectUnit(id: string | null) {
    setActiveUnit(id)
  }

  function openUnit(id: string) {
    const unit = wayraUnitsById[id]
    if (!unit) return
    setFloorId(floorForPiso(unit.piso).id)
    setFormat(defaultFormat(id))
    setScene({ name: "plantas" })
    selectUnit(id)
  }

  function goSection(next: Scene) {
    setMenuOpen(false)
    setLightbox(null)
    if (lockRef.current) return
    if (phaseRef.current !== "room") {
      pendingScene.current = next.name === "spin" ? null : next
      void entrar()
      return
    }
    const current = sceneRef.current
    if (next.name !== "spin" && next.name !== current.name) {
      if (current.name === "plantas" || unitRef.current) backToRef.current = { name: "plantas" }
      else if (current.name === "spin" || current.name === "top") backToRef.current = { name: "spin" }
    }
    if (next.name === "spin") {
      selectUnit(null)
      void showSpin()
      return
    }
    if (next.name !== "plantas") selectUnit(null)
    setScene(next)
  }

  function back() {
    if (lockRef.current) return
    if (lightRef.current) {
      setLightbox(null)
      return
    }
    if (unitRef.current && sceneRef.current.name === "plantas") {
      selectUnit(null)
      return
    }
    const current = sceneRef.current
    if (current.name === "spin") {
      setRevealed(false)
      setPhase("cover")
      return
    }
    if (current.name === "plantas" || current.name === "top") {
      void showSpin()
      return
    }
    if (backToRef.current.name === "plantas") {
      setScene({ name: "plantas" })
      return
    }
    void showSpin()
  }

  const menuCurrent =
    !revealed || phase !== "room"
      ? "intro"
      : scene.name === "gallery"
        ? scene.id === "amenities"
          ? "amenities"
          : "galeria"
        : scene.name === "top" || scene.name === "spin"
          ? "edificio"
          : scene.name

  const label = useMemo(() => {
    if (scene.name === "top") return "Terraza de Wayra Boulevard"
    return `Wayra Boulevard, vista a ${stop} grados`
  }, [scene.name, stop])

  const unit = activeUnit ? wayraUnitsById[activeUnit] : null
  const colorsOn = useCatalog()?.showAvailabilityColors ?? showAvailabilityColors

  return (
    <main className={["wy", colorsOn ? "is-availability" : "", unit ? "is-unit" : ""].filter(Boolean).join(" ")} data-testid="wayra-app" data-stop={stop}>
      <MediaStage ref={stageRef} label={label} lift={phase === "room"} />

      {!revealed ? (
        <section className="ph-cover" data-testid="wayra-cover">
          <picture>
            <source media="(max-width: 800px)" srcSet="/wayra/intro/still-1280.webp" />
            <img
              className="ph-cover-photo"
              src="/wayra/intro/still.webp"
              alt="Vista aérea de Wayra Boulevard sobre el río"
              fetchPriority="high"
              onLoad={preloadIntro}
            />
          </picture>
          <button className="ph-round bronze menu" type="button" aria-label="Menú" onClick={() => setMenuOpen(true)}>
            <MenuIcon />
          </button>
          <button className="ph-round dark full" type="button" aria-label="Pantalla completa" onClick={toggleFullscreen}>
            <FullIcon />
          </button>
          <div className="ph-cover-center">
            <img className="ph-cover-logo" src="/wayra/logo/wayra-wordmark-white.png" alt="Wayra Boulevard" />
          </div>
          <button className="ph-ingresar" type="button" data-testid="wayra-ingresar" onClick={() => void entrar()}>
            Entrar
          </button>
        </section>
      ) : null}

      {revealed ? (
        <header className="ph-top">
          <div className="ph-top-left">
            <button className="ph-round bronze" type="button" aria-label="Menú" onClick={() => setMenuOpen(true)}>
              <MenuIcon />
            </button>
            <button className="ph-round dark" type="button" aria-label="Volver" data-testid="wayra-back" onClick={back}>
              <BackIcon />
            </button>
            <button
              className="ph-round light ph-grid"
              type="button"
              aria-label="Plantas"
              disabled={busy}
              onClick={() => {
                if (unit) {
                  selectUnit(null)
                  setScene({ name: "plantas" })
                  return
                }
                goSection({ name: "plantas" })
              }}
            >
              <GridIcon />
            </button>
          </div>
          <div className="ph-top-right">
            {unit ? (
              <button className="ph-pill" type="button" data-testid="wayra-cambiar-planta" onClick={() => selectUnit(null)}>
                Cambiar planta
              </button>
            ) : phase === "room" && (scene.name === "spin" || scene.name === "top") ? (
              <>
                <button className="ph-pill" type="button" aria-pressed={scene.name === "top"} disabled={busy} onClick={() => void goTop()}>
                  Terraza
                </button>
                <button className="ph-pill" type="button" data-testid="wayra-ingresar-plantas" disabled={busy} onClick={() => goSection({ name: "plantas" })}>
                  Ver Plantas
                </button>
                <button className="ph-pill" type="button" disabled={busy} onClick={() => goSection({ name: "gallery", id: "exteriores" })}>
                  Galería
                </button>
                <button className="ph-round light ph-ico" type="button" aria-label="Terraza" disabled={busy} onClick={() => void goTop()}>
                  <PinIcon />
                </button>
                <button className="ph-round light ph-ico" type="button" aria-label="Ver Plantas" disabled={busy} onClick={() => goSection({ name: "plantas" })}>
                  <GridIcon />
                </button>
                <button className="ph-round light ph-ico" type="button" aria-label="Galería" disabled={busy} onClick={() => goSection({ name: "gallery", id: "exteriores" })}>
                  <ImageIcon />
                </button>
              </>
            ) : null}
            {phase === "room" ? <ViewQr url={wayraUrl(queryOf({ phase, revealed, scene, stop, floorId, unit: activeUnit, format }))} testId="wayra-qr" /> : null}
            <button className="ph-round dark" type="button" aria-label="Pantalla completa" onClick={toggleFullscreen}>
              <FullIcon />
            </button>
          </div>
        </header>
      ) : null}

      {phase === "room" && scene.name === "spin" ? (
        <>
          <div
            className="wy-gesture"
            onPointerDown={(event) => {
              if (event.button !== 0) return
              swipeRef.current = { x: event.clientX, y: event.clientY, dragged: false }
            }}
            onPointerMove={(event) => {
              const start = swipeRef.current
              if (!start || start.dragged) return
              if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) return
              start.dragged = true
              setGestureDrag(true)
            }}
            onPointerUp={(event) => {
              const start = swipeRef.current
              swipeRef.current = null
              setGestureDrag(false)
              if (!start || busy) return
              const dx = event.clientX - start.x
              const dy = event.clientY - start.y
              if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy)) return
              void go(dx < 0 ? "right" : "left")
            }}
            onPointerCancel={() => {
              swipeRef.current = null
              setGestureDrag(false)
            }}
          />
          <div className="ph-arrows">
            <button className="ph-arrow left" type="button" aria-label="Girar a la izquierda" disabled={busy} onClick={() => void go("left")}>
              <Chevron dir="left" />
            </button>
            <span className="ph-giro">Giro 360</span>
            <button className="ph-arrow right" type="button" aria-label="Girar a la derecha" disabled={busy} onClick={() => void go("right")}>
              <Chevron dir="right" />
            </button>
          </div>
          <ExteriorMarker
            points={exteriorHotspot(stop).points}
            anchor={exteriorHotspot(stop).anchor}
            title="Wayra Boulevard"
            hidden={busy || gestureDrag}
            onEnter={() => goSection({ name: "plantas" })}
            onSpin={(dir) => void go(dir)}
            testId="wayra-exterior-ingresar"
          />
        </>
      ) : null}

      {phase === "room" && scene.name === "top" ? <p className="ph-floatchip" data-testid="wayra-top">Terraza</p> : null}

      {phase === "room" && scene.name === "gallery" ? (
        <Gallery id={scene.id} onOpen={(index) => setLightbox({ items: galleries[scene.id].items, index })} />
      ) : null}

      {phase === "room" && scene.name === "plantas" ? (
        <Plantas floorId={floorId} selectedId={activeUnit} onFloor={setFloorId} onOpenUnit={openUnit} />
      ) : null}

      {phase === "room" && scene.name === "ubicacion" ? <LocationMap /> : null}
      {phase === "room" && scene.name === "contacto" ? <ContactPanel /> : null}

      {menuOpen ? (
        <>
          <button className="ph-scrim" type="button" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />
          <aside className="ph-menu" data-testid="wayra-menu">
            <button className="ph-menu-x" type="button" aria-label="Cerrar" onClick={() => setMenuOpen(false)}>
              <CloseIcon />
            </button>
            <img className="ph-menu-logo" src="/wayra/logo/wayra-wordmark.png" alt="Wayra Boulevard" />
            <nav>
              {MENU.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={menuCurrent === item.id ? "page" : undefined}
                  onClick={() => (item.id === "intro" ? (setMenuOpen(false), setRevealed(false), setPhase("cover")) : goSection(item.scene))}
                >
                  <MenuGlyph id={item.id} />
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="ph-menu-foot">
              <div className="ph-menu-social">
                <a href={WAYRA_INSTAGRAM} target="_blank" rel="noreferrer" aria-label="Instagram">
                  <InstagramIcon />
                </a>
                <a href={whatsappProjectLink()} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                  <WhatsIcon />
                </a>
              </div>
              <span>Gewin · Aisenson</span>
            </div>
          </aside>
        </>
      ) : null}

      {phase === "room" && scene.name === "plantas" && unit ? (
        <UnitView unit={unit} format={format} onFormat={setFormat} onClose={() => selectUnit(null)} />
      ) : null}
      {lightbox ? (
        <Lightbox
          items={lightbox.items}
          index={lightbox.index}
          onIndex={(index) => setLightbox((current) => (current ? { ...current, index } : current))}
          onClose={() => setLightbox(null)}
        />
      ) : null}
      <p className="sr-only" aria-live="polite">
        {label}
      </p>
    </main>
  )
}
