"use client"

import { useEffect, useState } from "react"
import QRCode from "qrcode"
import "./view-qr.css"

function QrIcon() {
  return (
    <svg className="view-qr-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 25 25" aria-hidden="true">
      <g className="stroke">
        <path d="M3 3H9V9H3V3Z" />
        <path d="M16 3H22V9H16V3Z" />
        <path d="M3 16H9V22H3V16Z" />
        <path d="M16 16H18V18H16V16Z" />
        <path d="M20 16H22V22H20" />
        <path d="M16 20H18V22H16" />
        <path d="M12 3V7" />
        <path d="M12 12H16" />
        <path d="M12 16V22" />
        <path d="M3 12H9" />
      </g>
    </svg>
  )
}

/**
 * Desktop QR for the screen the visitor is on. Shared by every showroom:
 * pass the public URL of the current view. Hidden on small screens.
 */
export function ViewQr({ url, testId = "view-qr" }: { url: string; testId?: string }) {
  const [open, setOpen] = useState(false)
  const [src, setSrc] = useState("")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return
    let dead = false
    QRCode.toDataURL(url, { margin: 1, width: 280, errorCorrectionLevel: "M" })
      .then((data) => {
        if (!dead) setSrc(data)
      })
      .catch(() => {
        if (!dead) setSrc("")
      })
    return () => {
      dead = true
    }
  }, [open, url])

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      event.preventDefault()
      event.stopImmediatePropagation()
      setOpen(false)
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [open])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="view-qr">
      <button
        className="view-qr-launch"
        type="button"
        aria-label="Ver esta pantalla en el celular"
        aria-expanded={open}
        data-testid={testId}
        onClick={() => setOpen((value) => !value)}
      >
        <QrIcon />
      </button>
      {open ? (
        <>
          <button className="view-qr-scrim" type="button" aria-label="Cerrar" onClick={() => setOpen(false)} />
          <div className="view-qr-card" role="dialog" aria-label="Código para el celular" data-url={url} data-testid={`${testId}-panel`}>
            {src ? <img src={src} alt="" data-testid={`${testId}-image`} /> : null}
            <p>Escaneá para ver esta pantalla en tu celular</p>
            <button type="button" onClick={() => void copy()}>
              {copied ? "Copiado" : "Copiar enlace"}
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}
