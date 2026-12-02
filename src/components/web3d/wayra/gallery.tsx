"use client"

import { useState } from "react"
import type { GalleryId } from "@/lib/wayra/media"
import { galleries } from "@/lib/wayra/media"

export function Gallery({
  id,
  onOpen,
}: {
  id: GalleryId
  onOpen: (index: number) => void
}) {
  const gallery = galleries[id]
  const [index, setIndex] = useState(0)
  const item = gallery.items[index] ?? gallery.items[0]
  const count = gallery.items.length

  function step(dir: number) {
    setIndex((current) => (current + dir + count) % count)
  }

  if (!item) return null

  return (
    <section className="ph-slide" data-testid={`wayra-gallery-${id}`} aria-label={gallery.title}>
      <img src={item.src} alt={item.alt} onClick={() => onOpen(index)} />
      <p className="ph-slide-cap">
        {gallery.title} · {item.caption}
      </p>
      {count > 1 ? (
        <div className="ph-arrows">
          <button className="ph-arrow left" type="button" aria-label="Anterior" onClick={() => step(-1)}>
            <Chevron />
          </button>
          <button className="ph-arrow right" type="button" aria-label="Siguiente" onClick={() => step(1)}>
            <Chevron right />
          </button>
        </div>
      ) : null}
    </section>
  )
}

function Chevron({ right = false }: { right?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d={right ? "M9 5.5 15.5 12 9 18.5" : "M15 5.5 8.5 12 15 18.5"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
