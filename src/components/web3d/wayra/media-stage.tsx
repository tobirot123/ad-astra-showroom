"use client"

import { forwardRef, useImperativeHandle, useRef, useState } from "react"

export type MediaHandle = {
  play: (opts: {
    src: string
    first: string
    last: string
    onPlaying?: () => void
  }) => Promise<void>
  show: (url: string) => Promise<void>
}

type Settle = () => void

async function decodeUrl(url: string) {
  const pre = new Image()
  pre.src = url
  try {
    await pre.decode()
  } catch {
    await new Promise<void>((resolve) => {
      pre.onload = () => resolve()
      pre.onerror = () => resolve()
    })
  }
}

async function decodeInto(img: HTMLImageElement, url: string) {
  if (img.getAttribute("src") === url && img.complete && img.naturalWidth > 0) return
  await decodeUrl(url)
  img.src = url
}

export const MediaStage = forwardRef<MediaHandle, { label: string; lift: boolean }>(function MediaStage(
  { label, lift },
  ref,
) {
  const holdRef = useRef<HTMLImageElement>(null)
  const shutterRef = useRef<HTMLImageElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const tokenRef = useRef(0)
  const settleRef = useRef<Settle | null>(null)
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)

  useImperativeHandle(ref, () => ({
    async show(url: string) {
      const my = ++tokenRef.current
      settleRef.current?.()
      settleRef.current = null
      const video = videoRef.current
      if (video) {
        video.pause()
        video.style.opacity = "0"
      }
      if (shutterRef.current) shutterRef.current.style.opacity = "0"
      const hold = holdRef.current
      if (hold) await decodeInto(hold, url)
      if (tokenRef.current !== my) return
      setPlaying(false)
      setProgress(0)
    },
    play(opts) {
      const my = ++tokenRef.current
      settleRef.current?.()
      const video = videoRef.current
      const hold = holdRef.current
      const shutter = shutterRef.current
      if (!video || !hold || !shutter) return Promise.resolve()

      return new Promise<void>((resolve) => {
        let settled = false
        let started = false
        let covered = false
        let startTimer = 0
        const settle = () => {
          if (settled) return
          settled = true
          if (settleRef.current === settle) settleRef.current = null
          window.clearTimeout(startTimer)
          setPlaying(false)
          resolve()
        }
        settleRef.current = settle

        const coverWithLast = () => {
          if (covered || tokenRef.current !== my) return
          covered = true
          shutter.style.opacity = "1"
          video.style.opacity = "0"
          video.pause()
          hold.src = opts.last
          window.requestAnimationFrame(() => {
            if (tokenRef.current !== my) return
            shutter.style.opacity = "0"
            settle()
          })
        }

        startTimer = window.setTimeout(() => {
          if (!started && tokenRef.current === my) coverWithLast()
        }, 8000)

        video.onended = () => {
          if (tokenRef.current !== my) return
          coverWithLast()
        }
        video.onerror = () => {
          if (tokenRef.current !== my || started) return
          const code = video.error?.code
          if (code === MediaError.MEDIA_ERR_DECODE || code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
            coverWithLast()
          }
        }
        video.onplaying = () => {
          if (tokenRef.current !== my) return
          started = true
          window.clearTimeout(startTimer)
          video.style.opacity = "1"
          setPlaying(true)
          opts.onPlaying?.()
        }
        video.ontimeupdate = () => {
          if (!video.duration || tokenRef.current !== my) return
          setProgress(video.currentTime / video.duration)
        }

        void (async () => {
          shutter.style.opacity = "0"
          video.style.opacity = "0"
          setProgress(0)
          await decodeInto(hold, opts.first)
          await decodeUrl(opts.last)
          if (tokenRef.current !== my) return
          shutter.src = opts.last
          video.muted = true
          video.playsInline = true
          if (video.getAttribute("src") !== opts.src) {
            video.src = opts.src
          } else {
            try {
              video.currentTime = 0
            } catch {
              /* not seekable yet */
            }
          }
          if (tokenRef.current !== my) return
          video.play().catch(() => {
            if (tokenRef.current === my) coverWithLast()
          })
        })()
      })
    },
  }))

  return (
    <div className="wy-media" aria-label={label}>
      <img ref={holdRef} className="wy-hold" alt="" draggable={false} />
      <video ref={videoRef} className="wy-video" muted playsInline preload="auto" />
      <img ref={shutterRef} className="wy-hold wy-shutter" alt="" draggable={false} />
      {playing ? (
        <div className="wy-progress" style={{ bottom: lift ? 92 : 18 }} aria-hidden>
          <span style={{ transform: `scaleX(${Math.min(1, progress)})` }} />
        </div>
      ) : null}
    </div>
  )
})
