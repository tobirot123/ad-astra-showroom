"use client"

import { FormEvent, useEffect, useRef, useState } from "react"
import { CloseIcon } from "./icons"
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
    <aside className="ph-sheet" role="dialog" aria-labelledby="wayra-unit-title" data-testid="wayra-sheet">
      <button ref={closeRef} className="ph-sheet-collapse" type="button" aria-label="Cerrar" onClick={onClose}>
        <CloseIcon />
      </button>
      <img className="ph-sheet-hero" src={render.src} alt={render.caption} />
      <div className="ph-sheet-body">
        <h2 id="wayra-unit-title">{unit.id}</h2>
        <p className="ph-sheet-sub">
          {tipologiaLabel(unit.tipologia)} · {floorLabel(unit.piso)}
        </p>
        {showAvailabilityColors && unit.estado ? <p className="ph-sheet-sub">{statusLabel(unit.estado)}</p> : null}
        <a className="ph-bronze" href={whatsappLink(unit)} target="_blank" rel="noreferrer">
          Escribir por WhatsApp
        </a>
        <p className="ph-sheet-note">Sobre {unitTitle(unit)}. +54 9 11 2693-5384</p>

        <dl className="ph-metrics">
          {areas.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{formatM2(row.value)} m²</dd>
            </div>
          ))}
        </dl>
        {showPrices && unit.precioUsd != null ? (
          <p className="wy-price" data-testid="wayra-price">
            {formatUsd(unit.precioUsd)}
          </p>
        ) : null}

        <figure className="ph-sheet-plan">
          <img src={plan} alt={`Planta 3D, ${floorLabel(unit.piso)}`} />
          <figcaption>{floor.plan3d ? "Planta 3D" : "Plano 2D"}</figcaption>
        </figure>

        {sent ? (
          <p className="ph-form-ok" role="status">
            Listo. En breve te escribimos.
          </p>
        ) : (
          <form className="ph-sheet-form" onSubmit={onSubmit} noValidate>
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
        )}
      </div>
    </aside>
  )
}
