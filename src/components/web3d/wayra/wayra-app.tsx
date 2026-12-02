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
import { floorForPiso, showAvailabilityColors, wayraUnitsById, whatsappProjectLink } from "@/lib/wayra/units"
import { ContactPanel } from "./contact-panel"
import { Gallery } from "./gallery"
import { Lightbox } from "./lightbox"
import { LocationMap } from "./location-map"
import { MediaStage, type MediaHandle } from "./media-stage"
import { Plantas } from "./plantas"
import { UnitSheet } from "./unit-sheet"

type Scene =
  | { name: "spin" }
  | { name: "top" }
  | { name: "gallery"; id: GalleryId }
  | { name: "plantas" }
  | { name: "ubicacion" }
  | { name: "contacto" }

type LightState = { items: GalleryItem[]; index: number }

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 7h14M5 12h14M5 17h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function WhatsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 3.2A8.7 8.7 0 0 0 4.6 16.3L3.4 20.6l4.4-1.2A8.8 8.8 0 1 0 12 3.2Zm4.8 12.3c-.2.6-1.2 1.1-1.7 1.1-.4.1-1 .1-1.6-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.8-4.4-4-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .5.4.2.6.7 2 .7 2.1.1.1 0 .3-.1.4l-.3.4c-.1.1-.2.3-.1.5.2.3.7 1.2 1.6 1.9 1.1.9 2 .1 2.2 1 .1.1.2.3.4.2l.6-.3c.2-.1.4-.1.5 0 .2.1 1.3.6 1.5.7.2.1.3.2.4.3.1.3 0 .7-.2 1.1Z"
      />
    </svg>
  )
}

function MenuGlyph({ id }: { id: string }) {
  const paths: Record<string, string> = {
    intro: "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-5v-5H10v5H5a1 1 0 0 1-1-1v-7.5Z",
    edificio: "M4 20V9l8-5 8 5v11H4Zm5-2h2v-3H9v3Zm4 0h2v-6h-2v6Z",
    plantas: "M5 4h14v6H5V4Zm0 8h6v8H5v-8Zm8 0h6v8h-6v-8Z",
    galeria: "M4 6h16v12H4V6Zm2 2v8h12V8H6Zm2 6 2.2-2.8 1.6 2 2.2-3 3 3.8H8Z",
    amenities: "M12 3.5 14 8h4.8l-3.9 2.9 1.5 4.6L12 12.8 7.6 15.5 9.1 11 5.2 8H10L12 3.5Z",
    ubicacion: "M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Zm0-8.2A1.8 1.8 0 1 1 12 9a1.8 1.8 0 0 1 0 3.8Z",
    contacto: "M7 4h3l1.2 3-1.8 1.1a12 12 0 0 0 5.5 5.5L16 12l3 1.2V17a2 2 0 0 1-2.2 2A15 15 0 0 1 5 6.2 2 2 0 0 1 7 4Z",
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[id] ?? paths.intro} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path
        d={dir === "left" ? "M14.5 5.5 8 12l6.5 6.5" : "M9.5 5.5 16 12l-6.5 6.5"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const MENU: { id: string; label: string; scene: Scene }[] = [
  { id: "intro", label: "Intro", scene: { name: "spin" } },
  { id: "edificio", label: "El edificio", scene: { name: "spin" } },
  { id: "plantas", label: "Plantas", scene: { name: "plantas" } },
  { id: "galeria", label: "Galería", scene: { name: "gallery", id: "exteriores" } },
  { id: "amenities", label: "Amenities", scene: { name: "gallery", id: "amenities" } },
  { id: "ubicacion", label: "Ubicación", scene: { name: "ubicacion" } },
  { id: "contacto", label: "Contacto", scene: { name: "contacto" } },
]

export function WayraApp({ initialUnit = null }: { initialUnit?: string | null }) {
  const stageRef = useRef<MediaHandle>(null)
  const lockRef = useRef(false)
  const spinHoldRef = useRef<HoldRef>({ kind: "intro", edge: "last" })
  const holdRef = useRef<HoldRef>({ kind: "intro", edge: initialUnit ? "last" : "first" })
  const stopRef = useRef<Stop>(0)
  const swipeRef = useRef<{ x: number; y: number } | null>(null)
  const introWarmRef = useRef<HTMLVideoElement | null>(null)
  const pendingScene = useRef<Scene | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  const [phase, setPhase] = useState<"cover" | "intro" | "room">(initialUnit ? "room" : "cover")
  const [revealed, setRevealed] = useState(Boolean(initialUnit))
  const [scene, setScene] = useState<Scene>(initialUnit ? { name: "plantas" } : { name: "spin" })
  const [stop, setStop] = useState<Stop>(0)
  const [hold, setHold] = useState<HoldRef>(holdRef.current)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState(!initialUnit)
  const [floorId, setFloorId] = useState(initialUnit ? floorForPiso(wayraUnitsById[initialUnit].piso).id : "PB")
  const [planMode, setPlanMode] = useState<"2d" | "3d">("2d")
  const [activeUnit, setActiveUnit] = useState<string | null>(initialUnit)
  const [lightbox, setLightbox] = useState<LightState | null>(null)
  const [mobile, setMobile] = useState(false)
  const [warm, setWarm] = useState<string[]>([])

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
    const ref = initialUnit
      ? ({ kind: "intro", edge: "last" } as const)
      : ({ kind: "intro", edge: "first" } as const)
    void stageRef.current?.show(holdUrl(ref, isMobileNow()))
    // The cover sits on top of the first frame. One shot, before Entrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
    const url = new URL(window.location.href)
    if (id) url.searchParams.set("unidad", id)
    else url.searchParams.delete("unidad")
    window.history.replaceState(null, "", url.pathname + url.search)
  }

  function openUnit(id: string) {
    const unit = wayraUnitsById[id]
    if (!unit) return
    setFloorId(floorForPiso(unit.piso).id)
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
    if (next.name === "spin") void showSpin()
    else setScene(next)
  }

  function back() {
    if (lockRef.current) return
    if (sceneRef.current.name === "top") {
      void showSpin()
      return
    }
    if (sceneRef.current.name !== "spin") {
      void showSpin()
      return
    }
    setRevealed(false)
    setPhase("cover")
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

  return (
    <main className={showAvailabilityColors ? "wy is-availability" : "wy"} data-testid="wayra-app" data-stop={stop}>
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
          <button className="ph-round bronze" type="button" aria-label="Menú" onClick={() => setMenuOpen(true)}>
            <MenuIcon />
          </button>
          <div className="ph-cover-center">
            <img className="ph-cover-logo" src="/wayra/logo/wayra-wordmark-white.png" alt="Wayra Boulevard" />
            <button className="ph-ingresar" type="button" data-testid="wayra-ingresar" onClick={() => void entrar()}>
              Ingresar
            </button>
          </div>
        </section>
      ) : null}

      {revealed ? (
        <header className="ph-top">
          <div className="ph-top-left">
            <button className="ph-round bronze" type="button" aria-label="Menú" onClick={() => setMenuOpen(true)}>
              <MenuIcon />
            </button>
            <button className="ph-round dark" type="button" aria-label="Volver" onClick={back}>
              <Chevron dir="left" />
            </button>
          </div>
          {phase === "room" && (scene.name === "spin" || scene.name === "top") ? (
            <div className="ph-top-right">
              <button className="ph-pill" type="button" aria-pressed={scene.name === "top"} disabled={busy} onClick={() => void goTop()}>
                Terraza
              </button>
              <button className="ph-pill" type="button" disabled={busy} onClick={() => goSection({ name: "plantas" })}>
                Ver Plantas
              </button>
              <button className="ph-pill" type="button" disabled={busy} onClick={() => goSection({ name: "gallery", id: "exteriores" })}>
                Galería
              </button>
            </div>
          ) : null}
        </header>
      ) : null}

      {phase === "room" && scene.name === "spin" ? (
        <>
          <div
            className="wy-gesture"
            onPointerDown={(event) => {
              if (event.button !== 0) return
              swipeRef.current = { x: event.clientX, y: event.clientY }
            }}
            onPointerUp={(event) => {
              const start = swipeRef.current
              swipeRef.current = null
              if (!start || busy) return
              const dx = event.clientX - start.x
              const dy = event.clientY - start.y
              if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy)) return
              void go(dx < 0 ? "right" : "left")
            }}
          />
          <div className="ph-arrows">
            <button className="ph-arrow left" type="button" aria-label="Girar a la izquierda" disabled={busy} onClick={() => void go("left")}>
              <Chevron dir="left" />
            </button>
            <button className="ph-arrow right" type="button" aria-label="Girar a la derecha" disabled={busy} onClick={() => void go("right")}>
              <Chevron dir="right" />
            </button>
            <span className="ph-giro">Giro</span>
          </div>
        </>
      ) : null}

      {phase === "room" && scene.name === "top" ? <p className="ph-floatchip" data-testid="wayra-top">Terraza</p> : null}

      {phase === "room" && scene.name === "gallery" ? (
        <Gallery id={scene.id} onOpen={(index) => setLightbox({ items: galleries[scene.id].items, index })} />
      ) : null}

      {phase === "room" && scene.name === "plantas" ? (
        <Plantas
          floorId={floorId}
          mode={planMode}
          selectedId={activeUnit}
          onFloor={(id) => {
            setFloorId(id)
            if (id === "SS") setPlanMode("2d")
          }}
          onMode={setPlanMode}
          onOpenUnit={openUnit}
          onOpenPlan={(item) => setLightbox({ items: [item], index: 0 })}
        />
      ) : null}

      {phase === "room" && scene.name === "ubicacion" ? <LocationMap /> : null}
      {phase === "room" && scene.name === "contacto" ? <ContactPanel /> : null}

      {menuOpen ? (
        <>
          <button className="ph-scrim" type="button" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />
          <aside className="ph-menu" data-testid="wayra-menu">
            <div className="ph-menu-top">
              <button className="ph-menu-x" type="button" aria-label="Cerrar" onClick={() => setMenuOpen(false)}>
                ×
              </button>
            </div>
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
              <a href={whatsappProjectLink()} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                <WhatsIcon />
              </a>
              <span>Wayra Boulevard</span>
            </div>
          </aside>
        </>
      ) : null}

      {unit ? (
        <>
          <button className="wy-sheet-back" type="button" aria-label="Cerrar ficha" onClick={() => selectUnit(null)} />
          <UnitSheet unit={unit} onClose={() => selectUnit(null)} />
        </>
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
