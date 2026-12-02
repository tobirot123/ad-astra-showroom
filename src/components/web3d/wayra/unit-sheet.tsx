"use client"

import { FormEvent, useEffect, useRef, useState } from "react"
import {
  areaRows,
  floorForPiso,
  floorLabel,
  formatM2,
  formatUsd,
  referenceRender,
  showAvailabilityColors,
  showPrices,
  statusLabel,
  tipologiaLabel,
  unitTitle,
  whatsappLink,
  type WayraUnit,
} from "@/lib/wayra/units"

export function UnitSheet({ unit, onClose }: { unit: WayraUnit; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const render = referenceRender(unit)
  const areas = areaRows(unit)
  const floor = floorForPiso(unit.piso)
  const plan = floor.plan3d ?? floor.plan2d

  useEffect(() => {
    closeRef.current?.focus()
    setSent(false)
    setError(null)
  }, [unit.id])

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
        body: JSON.stringify({
          project: "wayra",
          unitId: unit.id,
          name,
          phone,
          email,
        }),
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

  return (
    <aside className="wy-sheet" role="dialog" aria-labelledby="wayra-unit-title" data-testid="wayra-sheet">
      <div className="wy-sheet-top">
        <div>
          <p className="wy-kicker">{unit.tipo === "local" ? "Local" : "Unidad"}</p>
          <h2 id="wayra-unit-title">{unit.id}</h2>
        </div>
        <button ref={closeRef} className="wy-close" type="button" aria-label="Cerrar" onClick={onClose}>
          ×
        </button>
      </div>

      <div className="wy-chips">
        <span>{floorLabel(unit.piso)}</span>
        <span>{tipologiaLabel(unit.tipologia)}</span>
        {showAvailabilityColors && unit.estado ? (
          <span className={`wy-status wy-status-${unit.estado}`}>{statusLabel(unit.estado)}</span>
        ) : null}
      </div>

      <dl className="wy-areas">
        {areas.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>
              {formatM2(row.value)} m²
            </dd>
          </div>
        ))}
      </dl>

      {showPrices && unit.precioUsd != null ? (
        <p className="wy-price" data-testid="wayra-price">
          {formatUsd(unit.precioUsd)}
        </p>
      ) : null}
      {showPrices && unit.financiacion ? <p className="wy-finance">{unit.financiacion}</p> : null}

      <figure className="wy-shot-wrap">
        <img className="wy-shot wy-plan-shot" src={plan} alt={`Planta 3D, ${floorLabel(unit.piso)}`} />
        <figcaption>{floor.plan3d ? "Planta 3D" : "Plano 2D"}</figcaption>
      </figure>
      <figure className="wy-shot-wrap">
        <img className="wy-shot" src={render.src} alt={render.caption} />
        <figcaption>{render.caption}</figcaption>
      </figure>

      <a className="wy-wa" href={whatsappLink(unit)} target="_blank" rel="noreferrer">
        Escribir por WhatsApp
      </a>
      <p className="wy-wa-note">Sobre {unitTitle(unit)}. +54 9 11 2693-5384</p>

      {sent ? (
        <p className="wy-form-ok" role="status">
          Listo. En breve te escribimos.
        </p>
      ) : (
        <form className="wy-form" onSubmit={onSubmit} noValidate>
          <p className="wy-kicker">Dejanos tus datos</p>
          <label className="wy-field">
            Nombre
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
          </label>
          <label className="wy-field">
            Teléfono
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
              inputMode="tel"
              required
            />
          </label>
          <label className="wy-field">
            Email
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              inputMode="email"
              type="email"
              required
            />
          </label>
          {error ? (
            <p className="wy-form-err" role="alert">
              {error}
            </p>
          ) : null}
          <button className="wy-submit" type="submit" disabled={sending}>
            {sending ? "Enviando…" : "Quiero que me contacten"}
          </button>
        </form>
      )}
    </aside>
  )
}
