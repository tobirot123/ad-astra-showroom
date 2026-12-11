"use client"

import { useState } from "react"
import { wayraContact, whatsappProjectLink } from "@/lib/wayra/units"

const QUERY = "Av.+Espa%C3%B1a+2040,+Buenos+Aires"

export function LocationMap() {
  const [satellite, setSatellite] = useState(false)
  const src = `https://www.google.com/maps?q=${QUERY}&z=16${satellite ? "&t=k" : ""}&output=embed`
  const open = `https://www.google.com/maps?q=${QUERY}&z=16`
  const dirs = `https://www.google.com/maps/dir/?api=1&destination=${QUERY}`

  return (
    <section className="ph-map-wrap" data-testid="wayra-ubicacion" aria-label="Ubicación">
      <iframe className="ph-gmap" title="Mapa de Wayra Boulevard, Av. España 2040" src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      <div className="ph-map-toggle" role="group" aria-label="Tipo de mapa">
        <button type="button" aria-pressed={!satellite} onClick={() => setSatellite(false)}>
          Mapa
        </button>
        <button type="button" aria-pressed={satellite} onClick={() => setSatellite(true)}>
          Satélite
        </button>
      </div>
      <div className="ph-map-card">
        <h2>Ramblas del Plata</h2>
        <p>{wayraContact.address}, Buenos Aires</p>
        <p>Costanera Sur, CABA. Gewin desarrolla. Aisenson proyecta.</p>
        <p>
          <a href={dirs} target="_blank" rel="noreferrer">
            Cómo llegar
          </a>
          {" · "}
          <a href={open} target="_blank" rel="noreferrer">
            Abrir el mapa
          </a>
          {" · "}
          <a href={whatsappProjectLink()} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        </p>
      </div>
    </section>
  )
}
