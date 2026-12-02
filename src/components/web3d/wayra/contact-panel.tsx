"use client"

import { FormEvent, useState } from "react"
import { WAYRA_PHONE, whatsappProjectLink } from "@/lib/wayra/units"

export function ContactPanel() {
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (name.trim().length < 2) return setError("Ingresá tu nombre.")
    if (phone.replace(/\D/g, "").length < 8) return setError("Ingresá un teléfono.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Ingresá un email válido.")
    setSending(true)
    setError(null)
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project: "wayra", unitId: "GENERAL", name, phone, email }),
      })
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      if (!response.ok) {
        setError(data?.error ?? "No pudimos enviar. Escribinos por WhatsApp.")
        return
      }
      setSent(true)
    } catch {
      setError("No pudimos enviar. Escribinos por WhatsApp.")
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="ph-contact" data-testid="wayra-contacto" aria-label="Contacto">
      <img className="ph-contact-photo" src="/wayra/exteriores/07-dusk-portal.webp" alt="" />
      <div className="ph-contact-panel">
        <div className="ph-contact-info">
          <h2>Contacto</h2>
          <p className="ph-contact-line">
            <a href={whatsappProjectLink()} target="_blank" rel="noreferrer">
              {WAYRA_PHONE} (WhatsApp)
            </a>
          </p>
          <p className="ph-contact-line">Ramblas del Plata, Av. España 2040</p>
          <p className="ph-contact-line">Costanera Sur, CABA</p>
          <p className="ph-contact-line">Gewin · Aisenson</p>
        </div>
        {sent ? (
          <p className="ph-form-ok" role="status">
            Listo. En breve te escribimos.
          </p>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <p className="ph-contact-ask">¿Tenés alguna consulta?</p>
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Nombre" />
            <input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" inputMode="email" placeholder="Correo electrónico" />
            <input value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" inputMode="tel" placeholder="Teléfono" />
            {error ? <p className="ph-form-err">{error}</p> : null}
            <button type="submit" disabled={sending || name.trim().length < 2}>
              {sending ? "Enviando…" : "Enviar"}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
