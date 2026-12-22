"use client"

import { useEffect, useRef } from "react"

// Snow over the whole site — for one minute, once per visit.
//
// The owner asked for about a minute, and that number is the whole design.
// Snow that never stops is a tax every reader pays on every page: a full-
// screen canvas repainting sixty times a second for as long as the tab is
// open, on phones, while they are trying to read. So it runs its minute and
// then takes itself off the page — the canvas is removed, the rAF loop ends,
// the resize listener goes with it. Nothing is left running.
//
// Once per visit, not once per page: sessionStorage carries the flag across
// client navigations and across a reload, so the reader meets the snow when
// they arrive and is then left alone for the rest of the session. A new tab
// is a new visit, which is the behaviour people expect of a greeting.
//
// Canvas, not DOM nodes. 90 flakes as <div>s is 90 elements the compositor
// has to lay out; as a canvas it is one.

const DURATION_MS = 60_000
const FADE_MS = 4_000
const SESSION_KEY = "lft-snow-shown"

interface Flake { x: number; y: number; r: number; vy: number; vx: number; drift: number; phase: number }

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    // Readers who asked for less motion get none of this.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return

    // Read the flag now, but do not set it until the minute is actually over.
    // Claiming the run up front looks tidy and is wrong: React mounts an
    // effect, tears it down and mounts it again in development, so the flag
    // would be spent by a run that never drew a frame and the second mount
    // would bail — no snow at all, in the one environment where you would be
    // watching for it. The flag marks a finished run, not an attempted one.
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return
    } catch {
      // Private mode can throw on sessionStorage. Snow once rather than never.
    }

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let w = 0, h = 0, dpr = 1
    let flakes: Flake[] = []
    let raf = 0
    let stopped = false
    const started = performance.now()

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Fewer flakes on a phone: same picture, a fraction of the fill cost.
      const count = w < 640 ? 45 : w < 1100 ? 70 : 95
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        // Spread down the viewport, not stacked above it. Starting every
        // flake off-screen means the slowest ones need ten-odd seconds to
        // arrive — a sixth of the whole minute spent on a nearly empty
        // screen. The reader should walk in on snow already falling.
        y: Math.random() * (h + h * 0.25) - h * 0.25,
        r: 1 + Math.random() * 2.6,
        vy: 18 + Math.random() * 42,
        vx: -6 + Math.random() * 12,
        drift: 10 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
      }))
    }

    resize()
    window.addEventListener("resize", resize)

    let last = performance.now()
    const frame = (now: number) => {
      if (stopped) return
      const dt = Math.min((now - last) / 1000, 0.05)   // a backgrounded tab must not teleport the snow
      last = now
      const elapsed = now - started

      if (elapsed >= DURATION_MS) { finish(); return }

      // Ease the last seconds out so it stops like weather, not like a switch.
      const left = DURATION_MS - elapsed
      const alpha = left < FADE_MS ? left / FADE_MS : 1

      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = alpha
      ctx.fillStyle = "#FFFFFF"
      ctx.shadowColor = "rgba(148,180,220,0.55)"
      ctx.shadowBlur = 2

      for (const f of flakes) {
        f.phase += dt * 1.6
        f.y += f.vy * dt
        f.x += (f.vx + Math.sin(f.phase) * f.drift) * dt
        if (f.y - f.r > h) { f.y = -f.r * 2; f.x = Math.random() * w }
        if (f.x < -10) f.x = w + 10
        else if (f.x > w + 10) f.x = -10
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }

      raf = requestAnimationFrame(frame)
    }

    /** Stop the loop and let go of the listener. Says nothing about whether
     *  the run completed, so an unmount cannot spend the once-per-visit flag. */
    const stop = () => {
      if (stopped) return
      stopped = true
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", resize)
    }

    /** The minute is up: stop, wipe the canvas, and take it out of the way. */
    const finish = () => {
      stop()
      ctx.clearRect(0, 0, w, h)
      canvas.style.display = "none"
      try { sessionStorage.setItem(SESSION_KEY, "1") } catch {}
    }

    raf = requestAnimationFrame(frame)
    return stop
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",   // never blocks a click, a scroll or a form
        zIndex: 60,              // over the sticky navbar (z-50), under nothing modal
      }}
    />
  )
}

export default Snowfall
