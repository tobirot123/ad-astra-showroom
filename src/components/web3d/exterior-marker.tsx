"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import type { FramePoint } from "@/lib/wayra/exterior-hotspot"
import "./exterior-marker.css"

const FRAME_W = 1920
const FRAME_H = 1080
const LEAVE_MS = 800

type Dir = "left" | "right"

/**
 * Exterior spin marker, shared by showrooms that hover a building to enter.
 * The dot stays on the building. The card and the lavender highlight appear
 * only while the pointer is on that building, and both hide while the spin is dragged.
 * A coarse pointer taps the building once to open the card, then taps Ingresar.
 */
export function ExteriorMarker({
  points,
  anchor,
  title,
  hidden = false,
  onEnter,
  onSpin,
  testId = "exterior-ingresar",
}: {
  points: readonly FramePoint[]
  anchor: FramePoint
  title: string
  hidden?: boolean
  onEnter: () => void
  onSpin?: (dir: Dir) => void
  testId?: string
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const overPoly = useRef(false)
  const overCard = useRef(false)
  const pinRef = useRef(false)
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const leaveTimer = useRef<number | null>(null)
  const [open, setOpen] = useState(false)
  const [hot, setHot] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [coarse, setCoarse] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const mq = window.matchMedia("(hover: none), (pointer: coarse)")
    const apply = () => setCoarse(mq.matches)
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const place = () => {
      const box = el.getBoundingClientRect()
      const scale = Math.max(box.width / FRAME_W, box.height / FRAME_H)
      const drawnW = FRAME_W * scale
      const drawnH = FRAME_H * scale
      setPos({
        x: (box.width - drawnW) / 2 + (anchor[0] / 100) * drawnW,
        y: (box.height - drawnH) / 2 + (anchor[1] / 100) * drawnH,
      })
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(el)
    return () => observer.disconnect()
  }, [anchor])

  useEffect(() => {
    return () => {
      if (leaveTimer.current != null) window.clearTimeout(leaveTimer.current)
    }
  }, [])

  function clearLeave() {
    if (leaveTimer.current != null) {
      window.clearTimeout(leaveTimer.current)
      leaveTimer.current = null
    }
  }

  function wantsCard() {
    return overPoly.current || overCard.current || pinRef.current
  }

  function armClose() {
    clearLeave()
    if (wantsCard()) return
    setHot(false)
    leaveTimer.current = window.setTimeout(() => {
      leaveTimer.current = null
      if (wantsCard()) return
      setOpen(false)
    }, LEAVE_MS)
  }

  function showFromHover() {
    if (coarse) return
    clearLeave()
    setHot(true)
    setOpen(true)
  }

  function pin() {
    pinRef.current = true
    setPinned(true)
    clearLeave()
    setHot(true)
    setOpen(true)
  }

  function unpin() {
    if (!pinRef.current) return
    pinRef.current = false
    setPinned(false)
    setHot(false)
    setOpen(false)
    clearLeave()
  }

  useEffect(() => {
    if (!hidden && !dragging) return
    clearLeave()
    pinRef.current = false
    setPinned(false)
    setOpen(false)
    setHot(false)
  }, [hidden, dragging])

  useEffect(() => {
    function onDown(event: PointerEvent) {
      const root = rootRef.current
      if (!root || root.contains(event.target as Node)) return
      unpin()
    }
    window.addEventListener("pointerdown", onDown)
    return () => window.removeEventListener("pointerdown", onDown)
  }, [])

  const suppressed = hidden || dragging
  const polygon = points.map(([x, y]) => `${(x / 100) * FRAME_W},${(y / 100) * FRAME_H}`).join(" ")
  const shown = open && !suppressed

  return (
    <div
      ref={rootRef}
      className={["xm", shown ? "is-open" : "", hot && !suppressed ? "is-hot" : "", suppressed ? "is-suppressed" : ""].filter(Boolean).join(" ")}
      style={pos ? ({ "--xm-x": `${pos.x}px`, "--xm-y": `${pos.y}px` } as CSSProperties) : undefined}
      data-testid="exterior-marker"
      data-open={shown ? "true" : "false"}
      data-pinned={pinned ? "true" : "false"}
    >
      <svg className="xm-svg" viewBox={`0 0 ${FRAME_W} ${FRAME_H}`} preserveAspectRatio="xMidYMid slice">
        <polygon
          className="xm-poly"
          points={polygon}
          onPointerOver={() => {
            overPoly.current = true
            showFromHover()
          }}
          onPointerOut={() => {
            overPoly.current = false
            if (dragRef.current?.moved) return
            if (!overCard.current && !pinRef.current) setHot(false)
            armClose()
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            dragRef.current = { x: event.clientX, y: event.clientY, moved: false }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            const drag = dragRef.current
            if (!drag || drag.moved) return
            if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return
            drag.moved = true
            overPoly.current = false
            setDragging(true)
            setHot(false)
            setOpen(false)
          }}
          onPointerUp={(event) => {
            const drag = dragRef.current
            dragRef.current = null
            setDragging(false)
            if (!drag) return
            const dx = event.clientX - drag.x
            const dy = event.clientY - drag.y
            if (drag.moved && Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy)) {
              onSpin?.(dx < 0 ? "right" : "left")
              return
            }
            if (coarse && !drag.moved) {
              pin()
              return
            }
            overPoly.current = document.elementFromPoint(event.clientX, event.clientY) === event.currentTarget
            if (overPoly.current) showFromHover()
            else armClose()
          }}
          onPointerCancel={() => {
            dragRef.current = null
            setDragging(false)
          }}
        />
      </svg>
      <span className="xm-dot" aria-hidden="true" />
      <div
        className="xm-card"
        inert={!shown}
        onPointerEnter={() => {
          overCard.current = true
          if (!coarse) {
            clearLeave()
            setOpen(true)
          }
        }}
        onPointerLeave={() => {
          overCard.current = false
          armClose()
        }}
      >
        <p>{title}</p>
        <button className="xm-go" type="button" data-testid={testId} disabled={hidden} onClick={onEnter}>
          Ingresar
        </button>
      </div>
    </div>
  )
}
