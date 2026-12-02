"use client"

import { useEffect, useRef, useState } from "react"
import { wayraContact, whatsappProjectLink } from "@/lib/wayra/units"

const TILE = 256
const MIN_ZOOM = 14
const MAX_ZOOM = 17

function world(lat: number, lng: number, zoom: number) {
  const n = 2 ** zoom
  const x = ((lng + 180) / 360) * n
  const rad = (lat * Math.PI) / 180
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n
  return { x: x * TILE, y: y * TILE, n }
}

export function LocationMap({ onBack }: { onBack: () => void }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; panX: number; panY: number } | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(16)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [tilesOk, setTilesOk] = useState(true)

  useEffect(() => {
    const el = frameRef.current
    if (!el) return
    const measure = () => {
      const rect = el.getBoundingClientRect()
      setSize({ w: rect.width, h: rect.height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const center = world(wayraContact.lat, wayraContact.lng, zoom)
  const originX = center.x - size.w / 2 - pan.x
  const originY = center.y - size.h / 2 - pan.y
  const tiles: { key: string; src: string; left: number; top: number }[] = []
  if (size.w > 0 && size.h > 0) {
    const x0 = Math.floor(originX / TILE)
    const y0 = Math.floor(originY / TILE)
    const x1 = Math.floor((originX + size.w) / TILE)
    const y1 = Math.floor((originY + size.h) / TILE)
    for (let x = x0; x <= x1; x += 1) {
      for (let y = y0; y <= y1; y += 1) {
        if (y < 0 || y >= center.n) continue
        const wrapped = ((x % center.n) + center.n) % center.n
        tiles.push({
          key: `${zoom}-${x}-${y}`,
          src: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${y}.png`,
          left: x * TILE - originX,
          top: y * TILE - originY,
        })
      }
    }
  }

  const pinX = center.x - originX
  const pinY = center.y - originY
  const osm = `https://www.openstreetmap.org/?mlat=${wayraContact.lat}&mlon=${wayraContact.lng}#map=16/${wayraContact.lat}/${wayraContact.lng}`
  const dirs = `https://www.openstreetmap.org/directions?to=${wayraContact.lat}%2C${wayraContact.lng}#map=16/${wayraContact.lat}/${wayraContact.lng}`

  return (
    <section className="wy-panel" data-testid="wayra-ubicacion" aria-label="Ubicación">
      <div className="wy-panel-head">
        <button className="wy-back" type="button" onClick={onBack}>
          ← Edificio
        </button>
        <div>
          <h2>Ubicación</h2>
          <p className="wy-lede">Ramblas del Plata, Costanera Sur, Ciudad de Buenos Aires.</p>
        </div>
      </div>

      <div className="wy-loc">
        <div
          ref={frameRef}
          className="wy-map"
          role="application"
          aria-label="Mapa de Ramblas del Plata, Costanera Sur"
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button, a")) return
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y }
          }}
          onPointerMove={(event) => {
            const current = drag.current
            if (!current || current.id !== event.pointerId) return
            setPan({
              x: current.panX + (event.clientX - current.x),
              y: current.panY + (event.clientY - current.y),
            })
          }}
          onPointerUp={() => {
            drag.current = null
          }}
        >
          {tilesOk
            ? tiles.map((tile) => (
                <img
                  key={tile.key}
                  src={tile.src}
                  alt=""
                  draggable={false}
                  style={{ left: tile.left, top: tile.top }}
                  onError={() => setTilesOk(false)}
                />
              ))
            : (
                <p className="wy-map-fallback">No pudimos cargar el mapa. Abrilo en OpenStreetMap.</p>
              )}
          <div className="wy-map-pin" style={{ left: pinX, top: pinY }}>
            <span>Wayra Boulevard</span>
            <i />
          </div>
          <div className="wy-map-tools">
            <button type="button" aria-label="Acercar" onClick={() => setZoom((value) => Math.min(MAX_ZOOM, value + 1))}>
              +
            </button>
            <button type="button" aria-label="Alejar" onClick={() => setZoom((value) => Math.max(MIN_ZOOM, value - 1))}>
              −
            </button>
          </div>
          <a className="wy-attrib" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            © OpenStreetMap
          </a>
        </div>

        <div className="wy-loc-copy">
          <p className="wy-kicker">Dónde</p>
          <h3>Ramblas del Plata</h3>
          <p>{wayraContact.address}</p>
          <p>Costanera Sur, CABA. Sobre el río, en el masterplan de IRSA.</p>
          <p>Gewin Real Estate desarrolla. Aisenson proyecta.</p>
          <div className="wy-loc-links">
            <a href={dirs} target="_blank" rel="noreferrer">
              Cómo llegar
            </a>
            <a href={osm} target="_blank" rel="noreferrer">
              Abrir el mapa
            </a>
            <a href={whatsappProjectLink()} target="_blank" rel="noreferrer">
              Escribir por WhatsApp
            </a>
          </div>
        </div>
      </div>

      <img
        className="wy-partners"
        src="/wayra/logo/partners-footer.png"
        alt="Gewin, IRSA, Aisenson, Abatte Daga y Delateral"
        loading="lazy"
      />
    </section>
  )
}
