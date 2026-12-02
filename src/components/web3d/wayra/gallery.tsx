"use client"

import type { GalleryId } from "@/lib/wayra/media"
import { galleries } from "@/lib/wayra/media"

export function Gallery({
  id,
  onOpen,
  onBack,
}: {
  id: GalleryId
  onOpen: (index: number) => void
  onBack: () => void
}) {
  const gallery = galleries[id]
  return (
    <section className="wy-panel" data-testid={`wayra-gallery-${id}`} aria-label={gallery.title}>
      <div className="wy-panel-head">
        <button className="wy-back" type="button" onClick={onBack}>
          ← Edificio
        </button>
        <div>
          <h2>{gallery.title}</h2>
          <p className="wy-lede">{gallery.lede}</p>
        </div>
      </div>
      <div className="wy-grid">
        {gallery.items.map((item, index) => (
          <button key={item.src} className="wy-card" type="button" onClick={() => onOpen(index)}>
            <img src={item.src} alt={item.alt} loading="lazy" decoding="async" />
            <span>{item.caption}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
