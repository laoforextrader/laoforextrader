"use client"

import { ContestAvatar, resolveAvatar } from "@/components/contest/avatars"
import Flag from "@/components/contest/Flag"
import { curSigned0, usd0 } from "@/components/contest/money"

// The winners' podium.
//
// The blocks are not drawn by eye. They come out of a one-point perspective
// solve (scratchpad/podium/build.py): one camera at a fixed height, every
// block projected through
//
//     s(Z) = D / Z ,  x = CX + s·X ,  y = HY + s·(Yeye − Y)
//
// which forces the thing the owner caught in the first draft — the visible
// depth of a block's top face is
//
//     (s(Zfront) − s(Zback)) · (Yeye − H)
//
// so a TALLER block shows a NARROWER top, and one level with the eye would
// show none at all. Drawing first place both taller and with a deeper top,
// as the first attempt did, cannot happen from a single viewpoint.
//
// Solved values, viewBox 1000×600:
//                 height   top face   front face   top edge at y
//   first            74     19.0 px     239.5 px       254.1
//   second/third     58     25.1 px     173.0 px       310.1
//
// Everything below is generated from those numbers; the only hand-written
// parts are the colours and the lighting.

export type PodiumWinner = {
  place: number
  displayName: string
  mtLogin?: string
  country?: string
  avatar?: string
  profit?: number
}

/** Where each winner stands, as a share of the frame. From the same solve. */
const SEAT = {
  1: { x: 50.0, top: 42.35, w: 33.46 },
  2: { x: 23.07, top: 51.68, w: 20.38 },
  3: { x: 76.93, top: 51.68, w: 20.38 },
} as const

/** The three blocks, straight out of the projection. */
const BLOCKS = [
  // place 2 — drawn first, it stands furthest back
  { n: 2, baseTop: "117.5,451.6 387.7,451.6 377.8,483.1 83.7,483.1",
          baseFace: "83.7,483.1 377.8,483.1 377.8,528.2 83.7,528.2",
          top: "172.3,284.9 352.2,284.9 332.6,310.1 128.8,310.1",
          face: "128.8,310.1 332.6,310.1 332.6,483.1 128.8,483.1",
          digit: { x: 230.7, y: 396.6, size: 97.8 },
          shadow: { cx: 230.7, cy: 532, rx: 161 } },
  { n: 3, baseTop: "612.3,451.6 882.5,451.6 916.3,483.1 622.2,483.1",
          baseFace: "622.2,483.1 916.3,483.1 916.3,528.2 622.2,528.2",
          top: "647.8,284.9 827.7,284.9 871.2,310.1 667.4,310.1",
          face: "667.4,310.1 871.2,310.1 871.2,483.1 667.4,483.1",
          digit: { x: 769.3, y: 396.6, size: 97.8 },
          shadow: { cx: 769.3, cy: 532, rx: 161 } },
  // place 1 — nearest the camera, so it is painted last and overlaps the rest
  { n: 1, baseTop: "304.1,460.5 695.9,460.5 713.7,493.6 286.3,493.6",
          baseFace: "286.3,493.6 713.7,493.6 713.7,540.0 286.3,540.0",
          top: "352.8,235.1 647.2,235.1 667.3,254.1 332.7,254.1",
          face: "332.7,254.1 667.3,254.1 667.3,493.6 332.7,493.6",
          digit: { x: 500.0, y: 373.9, size: 100.5 },
          shadow: { cx: 500, cy: 544, rx: 228 } },
] as const

/** Light cones, widest at the floor. Blurred as a group so they read as light. */
const BEAMS = [
  { d: "M472 -60 L528 -60 L650 470 L350 470 Z", o: 1 },
  { d: "M436 -60 L472 -60 L368 470 L190 470 Z", o: 0.62 },
  { d: "M528 -60 L564 -60 L810 470 L632 470 Z", o: 0.62 },
  { d: "M404 -60 L436 -60 L208 470 L40 470 Z", o: 0.34 },
  { d: "M564 -60 L596 -60 L960 470 L792 470 Z", o: 0.34 },
] as const

function Scene() {
  return (
    <svg viewBox="0 0 1000 600" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        {/* Light theme */}
        <radialGradient id="pd-L-bg" cx="50%" cy="0%" r="82%">
          <stop offset="0%" stopColor="#fbfbfc" /><stop offset="32%" stopColor="#f2f2f4" />
          <stop offset="68%" stopColor="#eaeaee" /><stop offset="100%" stopColor="#e1e1e6" />
        </radialGradient>
        <linearGradient id="pd-L-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity=".62" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pd-L-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" /><stop offset="100%" stopColor="#f7f7f9" />
        </linearGradient>
        <linearGradient id="pd-L-face1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f1f1f4" /><stop offset="60%" stopColor="#e6e6ea" />
          <stop offset="100%" stopColor="#dadae0" />
        </linearGradient>
        <linearGradient id="pd-L-face2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ececf0" /><stop offset="60%" stopColor="#e0e0e6" />
          <stop offset="100%" stopColor="#d3d3db" />
        </linearGradient>
        <linearGradient id="pd-L-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eaeaee" /><stop offset="100%" stopColor="#d9d9e0" />
        </linearGradient>
        {/* Dark theme — same geometry, different palette */}
        <radialGradient id="pd-D-bg" cx="50%" cy="0%" r="82%">
          <stop offset="0%" stopColor="#2b313a" /><stop offset="32%" stopColor="#21262d" />
          <stop offset="68%" stopColor="#191e25" /><stop offset="100%" stopColor="#11141a" />
        </radialGradient>
        <linearGradient id="pd-D-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".42" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity=".17" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pd-D-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#596270" /><stop offset="100%" stopColor="#4a525e" />
        </linearGradient>
        <linearGradient id="pd-D-face1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#363d47" /><stop offset="60%" stopColor="#2b313a" />
          <stop offset="100%" stopColor="#21262e" />
        </linearGradient>
        <linearGradient id="pd-D-face2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2f353e" /><stop offset="60%" stopColor="#252b33" />
          <stop offset="100%" stopColor="#1b2027" />
        </linearGradient>
        <linearGradient id="pd-D-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2d333c" /><stop offset="100%" stopColor="#1e232a" />
        </linearGradient>

        <filter id="pd-soft" x="-50%" y="-20%" width="200%" height="150%">
          <feGaussianBlur stdDeviation="17" />
        </filter>
        <filter id="pd-shadow" x="-70%" y="-200%" width="240%" height="500%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
      </defs>

      {/* Both palettes are in the DOM; CSS shows one. Swapping fills on a
          theme class would need the class to reach inside <svg>, and a
          second <svg> would double the markup for no gain. */}
      <g className="hidden dark:block">
        <rect width="1000" height="600" fill="url(#pd-D-bg)" />
        <g filter="url(#pd-soft)">
          {BEAMS.map((b, i) => <path key={i} d={b.d} fill="url(#pd-D-beam)" opacity={b.o} />)}
        </g>
        {BLOCKS.map(b => (
          <ellipse key={b.n} cx={b.shadow.cx} cy={b.shadow.cy} rx={b.shadow.rx} ry="13"
                   fill="#000" opacity=".62" filter="url(#pd-shadow)" />
        ))}
        {BLOCKS.map(b => (
          <g key={b.n}>
            <polygon points={b.baseTop} fill="url(#pd-D-top)" />
            <polygon points={b.baseFace} fill="url(#pd-D-base)" />
            <polygon points={b.top} fill="url(#pd-D-top)" />
            <polygon points={b.face} fill={`url(#pd-D-face${b.n === 1 ? 1 : 2})`} />
            <text x={b.digit.x} y={b.digit.y} textAnchor="middle" dominantBaseline="central"
                  fontFamily="Arial, Helvetica, sans-serif" fontSize={b.digit.size}
                  fontWeight="700" fill="#7b8491" opacity=".9">{b.n}</text>
          </g>
        ))}
      </g>

      <g className="dark:hidden">
        <rect width="1000" height="600" fill="url(#pd-L-bg)" />
        <g filter="url(#pd-soft)">
          {BEAMS.map((b, i) => <path key={i} d={b.d} fill="url(#pd-L-beam)" opacity={b.o} />)}
        </g>
        {BLOCKS.map(b => (
          <ellipse key={b.n} cx={b.shadow.cx} cy={b.shadow.cy} rx={b.shadow.rx} ry="13"
                   fill="#9a9aa4" opacity=".34" filter="url(#pd-shadow)" />
        ))}
        {BLOCKS.map(b => (
          <g key={b.n}>
            <polygon points={b.baseTop} fill="url(#pd-L-top)" />
            <polygon points={b.baseFace} fill="url(#pd-L-base)" />
            <polygon points={b.top} fill="url(#pd-L-top)" />
            <polygon points={b.face} fill={`url(#pd-L-face${b.n === 1 ? 1 : 2})`} />
            <text x={b.digit.x} y={b.digit.y} textAnchor="middle" dominantBaseline="central"
                  fontFamily="Arial, Helvetica, sans-serif" fontSize={b.digit.size}
                  fontWeight="700" fill="#8e8e94" opacity=".9">{b.n}</text>
          </g>
        ))}
      </g>
    </svg>
  )
}

/**
 * One winner, standing on their block.
 *
 * Sizes are in `cqw` — a share of the podium's own width — so the whole
 * group shrinks with the frame instead of spilling off a phone. The block
 * the text sits on scales the same way, so the two never drift apart.
 */
function Standing({ place, who, prize, t, currency }: {
  place: 1 | 2 | 3
  who?: PodiumWinner
  prize?: number
  t: any
  currency?: string
}) {
  const seat = SEAT[place]
  const big = place === 1
  const def = who ? resolveAvatar(who.avatar, who.mtLogin || String(place)) : null

  return (
    <div
      className="absolute flex flex-col items-center text-center"
      style={{
        left: `${seat.x}%`,
        top: `${seat.top}%`,
        width: `${seat.w + 14}%`,
        transform: "translate(-50%, -100%)",
        paddingBottom: "1.2cqw",
      }}
    >
      {who ? (
        <>
          {def && (
            <span
              className={`rounded-full bg-bk-surface shadow-[0_2px_10px_rgba(0,0,0,.16)] ring-2 ${
                big ? "ring-gold-line" : place === 2 ? "ring-bk-line" : "ring-[#c9a384]"
              }`}
              style={{ padding: "0.35cqw" }}
            >
              <ContestAvatar def={def} size={big ? 64 : 50} />
            </span>
          )}
          <span className="mt-[0.9cqw] flex max-w-full items-center justify-center gap-[0.6cqw]">
            <Flag value={who.country} size={big ? 17 : 14} fallback="LA" />
            <span className="truncate font-bold leading-tight"
                  style={{ fontSize: big ? "2.3cqw" : "1.95cqw" }}>
              {who.displayName}
            </span>
          </span>
          {who.mtLogin && (
            <span className="font-mono text-bk-muted" style={{ fontSize: big ? "1.45cqw" : "1.3cqw" }}>
              #{who.mtLogin}
            </span>
          )}
          <span
            className={`mt-[0.5cqw] font-mono font-bold tabular-nums ${(who.profit ?? 0) >= 0 ? "text-ok" : "text-bad"}`}
            style={{ fontSize: big ? "2.7cqw" : "2.2cqw" }}
          >
            {curSigned0(who.profit, currency)}
          </span>
          {usd0(who.profit, currency) && (
            <span className="font-mono text-bk-muted" style={{ fontSize: big ? "1.5cqw" : "1.35cqw" }}>
              {usd0(who.profit, currency)}
            </span>
          )}
          {typeof prize === "number" && prize > 0 && (
            <span
              className={`mt-[0.6cqw] inline-block rounded-full border font-bold ${
                big ? "border-gold-line bg-gold-soft text-gold-ink" : "border-bk-line bg-bk-surface text-bk-ink"
              }`}
              style={{ fontSize: big ? "1.5cqw" : "1.35cqw", padding: "0.35cqw 1.1cqw" }}
            >
              {t.prizeLabel} ${prize}
            </span>
          )}
        </>
      ) : (
        /* An empty place keeps its block and says why nobody is on it. */
        <>
          <span className="flex items-center justify-center rounded-full border border-dashed border-bk-line bg-bk-sunken text-bk-line"
                style={{ width: "5.2cqw", height: "5.2cqw", fontSize: "2.4cqw" }}>
            —
          </span>
          <span className="mt-[0.9cqw] font-bold text-bk-muted" style={{ fontSize: "1.95cqw" }}>
            {t.vacant}
          </span>
          <span className="mt-[0.2cqw] leading-snug text-bk-muted" style={{ fontSize: "1.4cqw" }}>
            {t.vacantWhy}
          </span>
        </>
      )}
    </div>
  )
}

export default function Podium({ winners, prizes, t, currency }: {
  winners: PodiumWinner[]
  prizes: Array<{ place?: number; amount?: number }>
  t: any
  currency?: string
}) {
  const at = (p: number) => winners.find(w => w.place === p)
  const prizeAt = (p: number) => prizes.find(x => x.place === p)?.amount
  return (
    <div
      className="relative w-full overflow-hidden rounded-[18px] border border-bk-line"
      style={{ aspectRatio: "1000 / 600", containerType: "inline-size" }}
    >
      <Scene />
      <Standing place={2} who={at(2)} prize={prizeAt(2)} t={t} currency={currency} />
      <Standing place={1} who={at(1)} prize={prizeAt(1)} t={t} currency={currency} />
      <Standing place={3} who={at(3)} prize={prizeAt(3)} t={t} currency={currency} />
    </div>
  )
}
