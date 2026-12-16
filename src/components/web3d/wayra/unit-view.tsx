"use client"

import { FormEvent, useEffect, useMemo, useRef, useState } from "react"
import { Lightbox } from "./lightbox"
import { Chevron, CubeIcon, ImageIcon, PlanIcon, WhatsIcon } from "./icons"
import { useCatalog } from "@/lib/catalog/context"
import { unitPlan } from "@/lib/wayra/unit-plans"
import type { WayraFormat } from "@/lib/wayra/links"
import {
  areaRows,
  floorForPiso,
  floorLabel,
  formatM2,
  formatUsd,
  referenceGallery,
  showAvailabilityColors,
  showPrices,
  statusLabel,
  tipologiaLabel,
  WAYRA_PHONE,
  WAYRA_WHATSAPP,
  whatsappLink,
  type WayraUnit,
} from "@/lib/wayra/units"

type FormatId = WayraFormat

const MIN_SCALE = 1
const MAX_SCALE = 2.8

export function UnitView({
  unit,
  onClose,
  format,
  onFormat,
}: {
  unit: WayraUnit
  onClose: () => void
  format: FormatId
  onFormat: (format: FormatId) => void
}) {
  const floor = floorForPiso(unit.piso)
  const catalog = useCatalog()
  const colorsOn = catalog?.showAvailabilityColors ?? showAvailabilityColors
  const pricesOn = catalog?.showPrices ?? showPrices
  const live = catalog?.units[unit.id]
  const estado = live?.estado ?? unit.estado
  const precio = live && live.mostrarPrecio === false ? null : (live?.precioUsd ?? unit.precioUsd)
  const plan = unitPlan(unit.id)
  const renders = useMemo(() => referenceGallery(unit), [unit])
  const [photo, setPhoto] = useState(0)
  const [full, setFull] = useState(false)
  const formats = useMemo(() => {
    const list: { id: FormatId; label: string }[] = []
    if (renders.length) list.push({ id: "gallery", label: "Galería" })
    if (plan?.plan3d) list.push({ id: "3d", label: "Planta 3D" })
    if (plan?.plan2d) list.push({ id: "2d", label: "Planos" })
    return list
  }, [plan?.plan2d, plan?.plan3d, renders.length])
  const [collapsed, setCollapsed] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [askOpen, setAskOpen] = useState(false)
  const frameRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; ox: number; oy: number } | null>(null)
  const [scale, setScale] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })

  useEffect(() => {
    setPhoto(0)
    setFull(false)
    setAskOpen(false)
    setSheetOpen(false)
  }, [unit.id, plan?.plan2d, plan?.plan3d])

  useEffect(() => {
    setScale(1)
    setPan({ x: 0, y: 0 })
  }, [format, unit.id])

  const planSrc = format === "2d" ? plan?.plan2d : format === "3d" ? plan?.plan3d : null
  const pin = format === "3d" ? plan?.markerInPlan3d : null

  useEffect(() => {
    const frame = frameRef.current
    if (!frame || format === "gallery") return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      setScale((current) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, current * (event.deltaY < 0 ? 1.08 : 0.92))))
    }
    frame.addEventListener("wheel", onWheel, { passive: false })
    return () => frame.removeEventListener("wheel", onWheel)
  }, [format, unit.id])
  const chip = `Planta ${floor.short === "PB" ? "baja" : floor.short}`
  const surfaces = areaRows(unit).map((row) => ({
    label: row.label === "Total" ? "Área total" : row.label,
    value: row.value,
  }))

  return (
    <section
      className={[
        "uv",
        format === "2d" ? "is-2d" : "",
        format === "gallery" ? "is-gallery" : "",
        collapsed ? "is-collapsed" : "",
        sheetOpen ? "is-open" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-testid="wayra-unit-view"
      data-format={format}
      aria-label={unit.id}
    >
      <div className="uv-stage">
        {format === "gallery" ? (
          <RenderReel images={renders} index={photo} onIndex={setPhoto} onOpen={() => setFull(true)} variant="stage" />
        ) : (
          <div
            ref={frameRef}
            className="uv-plate-frame"
            onPointerDown={(event) => {
              if (event.button !== 0) return
              if ((event.target as HTMLElement).closest("button, a")) return
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: pan.x, oy: pan.y }
            }}
            onPointerMove={(event) => {
              const current = drag.current
              if (!current || current.id !== event.pointerId) return
              setPan({ x: current.ox + (event.clientX - current.x), y: current.oy + (event.clientY - current.y) })
            }}
            onPointerUp={() => {
              drag.current = null
            }}
            onDoubleClick={() => {
              setScale(1)
              setPan({ x: 0, y: 0 })
            }}
          >
            <div className="uv-fit" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})` }}>
              {planSrc ? (
                <img
                  src={planSrc}
                  alt={`${format === "2d" ? "Plano" : "Planta 3D"} ${unit.id}, ${floorLabel(unit.piso)}`}
                  draggable={false}
                  loading="lazy"
                  data-testid="wayra-unit-plan"
                />
              ) : null}
              {pin ? <i className="uv-pin" style={{ left: `${pin.x}%`, top: `${pin.y}%` }} /> : null}
            </div>
          </div>
        )}

        <p className="ph-floatchip uv-chip">{chip}</p>

        <div className="uv-drum" role="tablist" aria-label="Formatos">
          {formats.map((item) => (
            <button key={item.id} type="button" role="tab" aria-pressed={format === item.id} data-testid={`wayra-format-${item.id}`} onClick={() => onFormat(item.id)}>
              <span>{item.label}</span>
              <FormatIcon id={item.id} />
            </button>
          ))}
        </div>

        <button className="uv-loc" type="button" onClick={onClose}>
          <span className="uv-loc-frame">
            <img src={floor.plan3d ?? floor.plan2d} alt="" />
            {plan ? <i className="uv-loc-pin" style={{ left: `${plan.floorMarker.x}%`, top: `${plan.floorMarker.y}%` }} /> : null}
          </span>
          <span>Ubicación en planta</span>
        </button>
      </div>

      <aside className="uv-panel">
        <RenderReel images={renders} index={photo} onIndex={setPhoto} onOpen={() => setFull(true)} variant="hero" />
        <div className="uv-body">
          <button className="uv-id" type="button" onClick={() => setSheetOpen((open) => !open)}>
            <span>
              <strong>{unit.id}</strong>
              <em>{tipologiaLabel(unit.tipologia)}</em>
            </span>
            {colorsOn && estado ? <b className={`uv-status is-${estado}`} data-testid="wayra-unit-status">{statusLabel(estado)}</b> : null}
          </button>
          {pricesOn && precio != null ? <p className="uv-price" data-testid="wayra-unit-price">{formatUsd(precio)}</p> : null}
          <a className="ph-bronze uv-cta" href={whatsappLink(unit)} target="_blank" rel="noreferrer" data-testid="wayra-unit-whatsapp">
            Consultar
          </a>

          <div className="uv-formats" role="tablist" aria-label="Formatos de la unidad">
            {formats.map((item) => (
              <button key={item.id} type="button" aria-pressed={format === item.id} onClick={() => onFormat(item.id)}>
                <i>
                  <FormatIcon id={item.id} />
                </i>
                {item.label}
              </button>
            ))}
          </div>

          <div className="uv-areas">
            <h3>Superficies</h3>
            <ul>
              {surfaces.map((row) => (
                <li key={row.label}>
                  <span>{row.label}</span>
                  <span>{formatM2(row.value)} m²</span>
                </li>
              ))}
            </ul>
          </div>

          {askOpen ? <AskForm unit={unit} onDone={() => setAskOpen(false)} /> : null}
        </div>
        <footer className="uv-foot">
          <button type="button" onClick={() => setAskOpen((open) => !open)}>
            Solicitar información
          </button>
          <div>
            <a href={`tel:+${WAYRA_WHATSAPP}`} aria-label={`Llamar al ${WAYRA_PHONE}`}>
              <PhoneMark />
            </a>
            <a href={whatsappLink(unit)} target="_blank" rel="noreferrer" aria-label="WhatsApp">
              <WhatsIcon />
            </a>
          </div>
        </footer>
      </aside>

      <button
        className="uv-collapse"
        type="button"
        aria-label={collapsed ? "Mostrar ficha" : "Ocultar ficha"}
        onClick={() => setCollapsed((value) => !value)}
      >
        <Chevron dir={collapsed ? "right" : "left"} />
      </button>
      {full ? (
        <Lightbox
          items={renders.map((item) => ({ ...item, alt: item.caption }))}
          index={photo}
          onIndex={setPhoto}
          onClose={() => setFull(false)}
        />
      ) : null}
    </section>
  )
}

function RenderReel({
  images,
  index,
  onIndex,
  onOpen,
  variant,
}: {
  images: { src: string; caption: string }[]
  index: number
  onIndex: (index: number) => void
  onOpen: () => void
  variant: "hero" | "stage"
}) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const count = images.length
  const current = images[index] ?? images[0]
  if (!current) return null
  const several = count > 1
  const next = images[(index + 1) % count]

  function step(dir: number) {
    onIndex((index + dir + count) % count)
  }

  return (
    <div
      className={variant === "hero" ? "uv-hero" : "uv-gallery"}
      data-testid={variant === "stage" ? "wayra-renders" : "wayra-hero-renders"}
    >
      <img
        src={current.src}
        alt={current.caption}
        draggable={false}
        loading={index === 0 ? "eager" : "lazy"}
        onPointerDown={(event) => {
          start.current = { x: event.clientX, y: event.clientY }
        }}
        onPointerUp={(event) => {
          if (!start.current) return
          const dx = event.clientX - start.current.x
          const dy = event.clientY - start.current.y
          start.current = null
          if (several && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy)) {
            step(dx < 0 ? 1 : -1)
            return
          }
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) onOpen()
        }}
      />
      {several && next ? <img className="uv-preload" src={next.src} alt="" loading="lazy" /> : null}
      {several ? (
        <>
          <button className="ph-arrow left" type="button" aria-label="Anterior" onClick={() => step(-1)}>
            <Chevron dir="left" />
          </button>
          <button className="ph-arrow right" type="button" aria-label="Siguiente" onClick={() => step(1)}>
            <Chevron dir="right" />
          </button>
          <p className="uv-render-count" data-testid="wayra-render-count">
            {index + 1}/{count}
          </p>
          <p className="uv-render-note">{current.caption}</p>
        </>
      ) : null}
    </div>
  )
}

function FormatIcon({ id }: { id: FormatId }) {
  if (id === "gallery") return <ImageIcon />
  if (id === "3d") return <CubeIcon />
  return <PlanIcon />
}

function PhoneMark() {
  return (
    <svg className="ph-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 25 25" aria-hidden="true">
      <g className="stroke">
        <path d="M7 3.5H10L11.5 7.5L9.2 9C10.4 11.6 12.4 13.6 15 14.8L16.5 12.5L20.5 14V17C20.5 18.4 19.3 19.6 17.9 19.4C11.4 18.5 6.5 13.6 5.6 7.1C5.4 5.7 6.6 4.5 8 4.5" />
        <path d="M15 5.5C17.2 5.5 19 7.3 19 9.5" />
      </g>
    </svg>
  )
}

function AskForm({ unit, onDone }: { unit: WayraUnit; onDone: () => void }) {
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    if (name.trim().length < 2) {
      setError("Ingresá tu nombre.")
      return
    }
    if (phone.replace(/\D/g, "").length < 8) {
      setError("Ingresá un teléfono.")
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Ingresá un email válido.")
      return
    }
    setSending(true)
    setError(null)
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project: "wayra", unitId: unit.id, name, phone, email }),
      })
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      if (!response.ok) {
        setError(data?.error ?? "No pudimos enviar. Probá de nuevo o escribinos por WhatsApp.")
        return
      }
      setSent(true)
    } catch {
      setError("No pudimos enviar. Probá de nuevo o escribinos por WhatsApp.")
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <p className="ph-form-ok" role="status">
        Listo. En breve te escribimos.{" "}
        <button type="button" onClick={onDone}>
          Cerrar
        </button>
      </p>
    )
  }

  return (
    <form className="ph-sheet-form uv-form" onSubmit={onSubmit} noValidate>
      <p>Solicitar información</p>
      <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Nombre" required />
      <input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" inputMode="email" type="email" placeholder="Correo electrónico" required />
      <input value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" inputMode="tel" placeholder="Teléfono" required />
      {error ? (
        <p className="ph-form-err" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={sending || name.trim().length < 2}>
        {sending ? "Enviando…" : "Enviar"}
      </button>
    </form>
  )
}
