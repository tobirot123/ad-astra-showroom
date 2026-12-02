"use client"

import { useEffect, useRef } from "react"
import type { GalleryItem } from "@/lib/wayra/media"

export function Lightbox({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: GalleryItem[]
  index: number
  onIndex: (index: number) => void
  onClose: () => void
}) {
  const item = items[index]
  const start = useRef<{ x: number; y: number } | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  if (!item) return null

  function step(dir: number) {
    onIndex((index + dir + items.length) % items.length)
  }

  return (
    <div
      className="wy-light"
      role="dialog"
      aria-modal="true"
      aria-label={item.caption}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget) return
        start.current = { x: event.clientX, y: event.clientY }
      }}
      onPointerUp={(event) => {
        if (!start.current) return
        const dx = event.clientX - start.current.x
        const dy = event.clientY - start.current.y
        start.current = null
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return
        step(dx < 0 ? 1 : -1)
      }}
    >
      <div className="wy-light-bar">
        <p>
          {item.caption}
          <span>
            {index + 1} / {items.length}
          </span>
        </p>
        <button ref={closeRef} className="wy-close wy-close-light" type="button" onClick={onClose} aria-label="Cerrar">
          ×
        </button>
      </div>
      <img
        src={item.src}
        alt={item.alt}
        draggable={false}
        onPointerDown={(event) => {
          start.current = { x: event.clientX, y: event.clientY }
        }}
        onPointerUp={(event) => {
          if (!start.current) return
          const dx = event.clientX - start.current.x
          const dy = event.clientY - start.current.y
          start.current = null
          if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return
          step(dx < 0 ? 1 : -1)
        }}
      />
      {items.length > 1 ? (
        <>
          <button className="wy-light-nav wy-light-prev" type="button" aria-label="Anterior" onClick={() => step(-1)}>
            ‹
          </button>
          <button className="wy-light-nav wy-light-next" type="button" aria-label="Siguiente" onClick={() => step(1)}>
            ›
          </button>
        </>
      ) : null}
    </div>
  )
}
