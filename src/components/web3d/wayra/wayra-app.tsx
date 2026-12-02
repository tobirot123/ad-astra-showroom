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
import { floorForPiso, showAvailabilityColors, wayraUnitsById } from "@/lib/wayra/units"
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

type LightState = { items: GalleryItem[]; index: number }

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

const DOCK: { id: "spin" | GalleryId | "plantas" | "ubicacion"; label: string }[] = [
  { id: "spin", label: "Edificio" },
  { id: "exteriores", label: "Exteriores" },
  { id: "amenidades", label: "Amenidades" },
  { id: "unidades", label: "Unidades" },
  { id: "plantas", label: "Plantas" },
  { id: "ubicacion", label: "Ubicación" },
]

export function WayraApp({ initialUnit = null }: { initialUnit?: string | null }) {
  const stageRef = useRef<MediaHandle>(null)
  const lockRef = useRef(false)
  const spinHoldRef = useRef<HoldRef>({ kind: "intro", edge: "last" })
  const holdRef = useRef<HoldRef>({ kind: "intro", edge: initialUnit ? "last" : "first" })
  const stopRef = useRef<Stop>(0)
  const swipeRef = useRef<{ x: number; y: number } | null>(null)
  const introWarmRef = useRef<HTMLVideoElement | null>(null)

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
      setPhase("room")
      setScene({ name: "spin" })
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

  function onDock(id: (typeof DOCK)[number]["id"]) {
    if (busyRef.current && phaseRef.current === "intro") return
    setLightbox(null)
    if (id === "spin") {
      void showSpin()
      return
    }
    if (id === "plantas") setScene({ name: "plantas" })
    else if (id === "ubicacion") setScene({ name: "ubicacion" })
    else setScene({ name: "gallery", id })
  }

  const dockCurrent = scene.name === "gallery" ? scene.id : scene.name === "top" ? "spin" : scene.name
  const label = useMemo(() => {
    if (scene.name === "top") return "Azotea de Wayra Boulevard"
    return `Wayra Boulevard, vista a ${stop} grados`
  }, [scene.name, stop])

  const unit = activeUnit ? wayraUnitsById[activeUnit] : null

  return (
    <main className={showAvailabilityColors ? "wy is-availability" : "wy"} data-testid="wayra-app" data-stop={stop}>
      <MediaStage ref={stageRef} label={label} lift={phase === "room"} />

      {!revealed ? (
        <section className="wy-cover" data-testid="wayra-cover">
          <picture>
            <source media="(max-width: 800px)" srcSet="/wayra/intro/still-1280.webp" />
            <img
              className="wy-cover-photo"
              src="/wayra/intro/still.webp"
              alt="Vista aérea de Wayra Boulevard sobre el río"
              fetchPriority="high"
              onLoad={preloadIntro}
            />
          </picture>
          <div className="wy-cover-card">
            <img className="wy-cover-logo" src="/wayra/logo/wayra-wordmark-white.png" alt="Wayra Boulevard" />
            <div className="wy-cover-bottom">
              <p className="wy-pitch">Donde la ciudad respira y la vida se abre.</p>
              <p className="wy-place">Ramblas del Plata · Costanera Sur</p>
              <button className="wy-entrar" type="button" onClick={() => void entrar()}>
                Entrar
              </button>
              <p className="wy-credit">Gewin · Aisenson</p>
            </div>
          </div>
        </section>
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
          <button className="wy-brand" type="button" onClick={() => void showSpin()} aria-label="Wayra Boulevard">
            <img src="/wayra/logo/wayra-wordmark-white.png" alt="" />
          </button>
          <button className="wy-azot" type="button" onClick={() => void goTop()} disabled={busy}>
            Azotea
          </button>
          <button
            className="wy-arrow wy-arrow-left"
            type="button"
            aria-label="Girar a la izquierda"
            disabled={busy}
            onClick={() => void go("left")}
          >
            <Chevron dir="left" />
          </button>
          <button
            className="wy-arrow wy-arrow-right"
            type="button"
            aria-label="Girar a la derecha"
            disabled={busy}
            onClick={() => void go("right")}
          >
            <Chevron dir="right" />
          </button>
          <div className="wy-stops" role="group" aria-label="Paradas del recorrido">
            {STOPS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === stop}
                disabled={busy || value === stop}
                onClick={() => void goTo(value)}
              >
                {value}°
              </button>
            ))}
          </div>
          {hint ? <p className="wy-hint">Usá las flechas para girar</p> : null}
        </>
      ) : null}

      {phase === "room" && scene.name === "top" ? (
        <div className="wy-top-ui" data-testid="wayra-top">
          <p className="wy-kicker">Azotea</p>
          <h2>Pileta y terraza</h2>
          <div>
            <button type="button" onClick={() => void showSpin()}>
              Volver al edificio
            </button>
            <button type="button" onClick={() => setScene({ name: "gallery", id: "amenidades" })}>
              Ver amenidades
            </button>
          </div>
        </div>
      ) : null}

      {phase === "room" && scene.name === "gallery" ? (
        <Gallery
          id={scene.id}
          onBack={() => void showSpin()}
          onOpen={(index) => setLightbox({ items: galleries[scene.id].items, index })}
        />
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
          onBack={() => void showSpin()}
        />
      ) : null}

      {phase === "room" && scene.name === "ubicacion" ? <LocationMap onBack={() => void showSpin()} /> : null}

      {phase === "room" ? (
        <nav className="wy-dock" aria-label="Secciones">
          {DOCK.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={dockCurrent === item.id ? "page" : undefined}
              disabled={busy}
              onClick={() => onDock(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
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
