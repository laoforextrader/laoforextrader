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

interface Flake {
  x: number; y: number; r: number
  vy: number; vx: number; drift: number; phase: number
  spin: number      // radians per second
  angle: number
  sprite: number    // which pre-drawn crystal
}

/**
 * Draw one six-armed crystal into its own small canvas, once.
 *
 * Stroking six arms with side-branches for every flake on every frame is
 * ninety path-heavy draws sixty times a second. Drawn once into an offscreen
 * canvas and then blitted, each flake costs one textured copy — which is what
 * makes real crystals affordable instead of the round dots they replace.
 */
function makeSprite(px: number, arms: number, branchiness: number): HTMLCanvasElement {
  const pad = 2
  const size = px * 2 + pad * 2
  const c = document.createElement("canvas")
  c.width = size
  c.height = size
  const g = c.getContext("2d")!
  g.translate(size / 2, size / 2)
  g.strokeStyle = "#FFFFFF"
  g.lineCap = "round"
  g.lineJoin = "round"
  g.lineWidth = Math.max(0.9, px * 0.16)

  for (let i = 0; i < arms; i++) {
    g.save()
    g.rotate((Math.PI * 2 * i) / arms)
    // ແກນຫຼັກ
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -px)
    g.stroke()
    // ກິ່ງຂ້າງ ສອງຄູ່
    for (const [at, len] of [[0.42, 0.34], [0.72, 0.22]] as const) {
      const y = -px * at
      const l = px * len * branchiness
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(-l * 0.72, y - l * 0.72)
      g.moveTo(0, y)
      g.lineTo(l * 0.72, y - l * 0.72)
      g.stroke()
    }
    // ປາຍແກນ ເປັນແງ່ງນ້ອຍ
    g.beginPath()
    g.moveTo(0, -px)
    g.lineTo(-px * 0.16, -px * 0.84)
    g.moveTo(0, -px)
    g.lineTo(px * 0.16, -px * 0.84)
    g.stroke()
    g.restore()
  }
  // ແກນກາງ
  g.beginPath()
  g.arc(0, 0, Math.max(0.8, px * 0.13), 0, Math.PI * 2)
  g.fillStyle = "#FFFFFF"
  g.fill()
  return c
}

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
    let sprites: HTMLCanvasElement[] = []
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

      // Three crystals at the size they will actually be shown, so the blit
      // is 1:1 and the arms stay crisp. Rebuilt on resize because dpr can
      // change when a window moves between screens.
      sprites = [
        makeSprite(Math.round(7 * dpr), 6, 1.0),
        makeSprite(Math.round(10 * dpr), 6, 0.85),
        makeSprite(Math.round(13 * dpr), 6, 1.1),
      ]

      // Fewer flakes on a phone: same picture, a fraction of the fill cost.
      // Trimmed a further fifth at the owner's call: a six-armed crystal
      // carries far more ink than the dot it replaced, so the count that
      // looked right as dots read as a blizzard once they had arms.
      const count = w < 640 ? 30 : w < 1100 ? 46 : 62
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        // Spread down the viewport, not stacked above it. Starting every
        // flake off-screen means the slowest ones need ten-odd seconds to
        // arrive — a sixth of the whole minute spent on a nearly empty
        // screen. The reader should walk in on snow already falling.
        y: Math.random() * (h + h * 0.25) - h * 0.25,
        r: 0.45 + Math.random() * 0.75,          // scale applied to the sprite
        vy: 16 + Math.random() * 38,
        vx: -6 + Math.random() * 12,
        drift: 10 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.1,
        angle: Math.random() * Math.PI * 2,
        sprite: Math.floor(Math.random() * 3),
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

      for (const f of flakes) {
        f.phase += dt * 1.6
        f.angle += f.spin * dt
        f.y += f.vy * dt
        f.x += (f.vx + Math.sin(f.phase) * f.drift) * dt

        const sprite = sprites[f.sprite]
        const half = (sprite.width / dpr) * f.r * 0.5

        if (f.y - half > h) { f.y = -half * 2; f.x = Math.random() * w }
        if (f.x < -half * 2) f.x = w + half
        else if (f.x > w + half * 2) f.x = -half

        // Far flakes are smaller AND fainter, which is what reads as depth.
        ctx.globalAlpha = alpha * (0.45 + f.r * 0.5)
        ctx.save()
        ctx.translate(f.x, f.y)
        ctx.rotate(f.angle)
        const side = (sprite.width / dpr) * f.r
        ctx.drawImage(sprite, -side / 2, -side / 2, side, side)
        ctx.restore()
      }
      ctx.globalAlpha = 1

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
