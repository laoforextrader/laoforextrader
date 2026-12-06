"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Arrow } from "@/components/contest/icons"
import { ROUND2, ROUND2_OPEN_AT, round2Phase, type Round2Phase } from "@/lib/contest/round2"
import type { Lang } from "@/lib/contest/i18n"

// The round-2 box. It takes the place the "registration is closed" notice used
// to hold, because that is the spot a visitor looks at to find out whether they
// can get in — and near the end of a round the honest answer stops being "no"
// and becomes "not yet, here is when".
//
// Three states, decided by `round2Phase`:
//   far   — the round in progress owns the box; this component renders nothing
//           and the caller keeps showing its own closed notice
//   tease — the countdown, loud enough to be read as news, with the way in
//           visibly present but NOT clickable. A button that works before the
//           doors open is a promise the form cannot keep.
//   open  — the clock is gone and the button is live.
//
// The clock starts at null and fills in after mount. A time rendered on the
// server is already stale when it reaches the browser; React treats the
// differing digit as a hydration failure, throws away the server tree and
// re-renders — which resets <html class="dark"> and used to drop these pages
// back to the light palette.

const pad = (n: number) => String(n).padStart(2, "0")

export function useRound2Phase(endAt?: string): Round2Phase | null {
  const [phase, setPhase] = useState<Round2Phase | null>(null)
  useEffect(() => {
    const tick = () => setPhase(round2Phase(endAt))
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [endAt])
  return phase
}

export default function Round2Strip({
  lang,
  endAt,
  compact,
}: {
  lang: Lang
  endAt?: string
  compact?: boolean
}) {
  const t = ROUND2[lang] ?? ROUND2.lo
  const [left, setLeft] = useState<number | null>(null)

  useEffect(() => {
    const tick = () => setLeft(Date.parse(ROUND2_OPEN_AT) - Date.now())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  // Before mount there is no clock and therefore nothing to say. Rendering the
  // "far" shape on the server and the "tease" shape in the browser would be the
  // hydration mismatch this file exists to avoid.
  if (left === null) return null
  const phase = round2Phase(endAt)
  if (phase === "far") return null

  const open = phase === "open"
  const s = Math.max(0, Math.floor(left / 1000))
  const days = Math.floor(s / 86400)
  const clock = `${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`

  return (
    <div
      className={`ct-card relative isolate overflow-hidden rounded-bk border border-[#2b3344] bg-[#0b0e15] text-white ${
        compact ? "px-3.5 py-2.5" : "px-4 py-3.5"
      }`}
    >
      <span aria-hidden className="ct-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3" />

      <div className="relative flex flex-wrap items-center gap-x-5 gap-y-3">
        {/* A width to ask for, not just a share of what is left. Without a
            basis this column kept shrinking instead of wrapping, so on a
            phone the heading came out one word per line while the clock and
            the button held their size beside it. */}
        <div className="min-w-0 flex-1 basis-[210px]">
          <span className="inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em]">
            <span className="ct-dot relative h-[6px] w-[6px] rounded-full bg-[#4d7cfe]" />
            <span className="text-[#8fb4ff]">{t.tag}</span>
          </span>
          <strong
            className={`mt-1 block font-bold leading-tight tracking-[-0.01em] ${
              compact ? "text-[14px]" : "text-[15.5px]"
            }`}
          >
            {t.title}
          </strong>
          {!compact && (
            <small className="mt-0.5 block text-[12px] leading-[1.5] text-white/50">
              {open ? t.openNow : t.note}
            </small>
          )}
        </div>

        {!open && (
          <div className="shrink-0 text-left sm:text-right">
            <span className="block text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/40">
              {t.opensIn}
            </span>
            {/* Gold, and a step larger than the panel's other figures: the owner
                wants the clock read first and read as prize-adjacent. Gold is
                otherwise reserved for money on these pages — the countdown is
                the one exception, granted deliberately. */}
            <b className="ct-gold flex items-baseline gap-1.5 font-mono font-bold leading-none tracking-[-0.02em] text-[#e3b561]">
              {days > 0 && (
                <span className={compact ? "text-[26px]" : "text-[32px]"}>
                  {days}
                  <span className="ml-0.5 text-[11.5px] font-medium text-[#e3b561]/70">{t.d}</span>
                </span>
              )}
              <span
                className={`tabular-nums ${
                  days > 0
                    ? compact
                      ? "text-[17px]"
                      : "text-[20px]"
                    : compact
                      ? "text-[26px]"
                      : "text-[32px]"
                }`}
              >
                {clock}
              </span>
            </b>
          </div>
        )}

        <div className="shrink-0">
          {open ? (
            <Link
              href="/contest/register"
              className="ct-cta group inline-flex min-h-[38px] items-center gap-1.5 rounded-bk bg-[#4d7cfe] px-4 text-[13.5px] font-semibold text-white no-underline"
            >
              {t.register}
              <span className="transition-transform duration-200 group-hover:translate-x-1">
                <Arrow />
              </span>
            </Link>
          ) : (
            /* Not a Link and not a disabled <button>: there is nothing to
               submit and nowhere to go yet, so it is a label shaped like the
               button it will become. `aria-disabled` tells a screen reader the
               same thing the grey tells everyone else. */
            <span
              aria-disabled="true"
              title={t.notYet}
              className="inline-flex min-h-[38px] cursor-not-allowed select-none items-center gap-2 rounded-bk border border-white/14 bg-white/[0.06] px-4 text-[13.5px] font-semibold text-white/40"
            >
              <LockIcon />
              {t.register}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
