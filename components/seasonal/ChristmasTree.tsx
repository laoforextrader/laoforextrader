"use client"

// The tree that stands behind the LFT wordmark through December.
//
// Drawn here rather than dropped in as a picture, on purpose. The reference
// the owner liked is watermarked stock art, so this is its silhouette redrawn
// from scratch: four tiers of needles with a sawtooth hem, two garlands, a
// handful of baubles, two bows and a faceted star. Being vector, it is sharp
// on any screen at any size and is a few kB of markup rather than a sprite
// that has to be fetched before the navbar looks finished.
//
// Everything that moves, moves in CSS — no timer, no state, nothing React
// re-renders sixty times a second behind a logo. Under prefers-reduced-motion
// it all stops and the tree simply stands there, which is the whole point of
// the setting.
//
// `gradId` exists because two of these can share a page (desktop bar and the
// mobile sheet) and duplicate SVG gradient ids would make the second one
// inherit the first one's fills.

let uid = 0

export function ChristmasTree({
  className = "",
  size = 46,
}: {
  className?: string
  size?: number
}) {
  const gradId = `lft-xmas-${++uid}`

  return (
    <span className={`lft-tree ${className}`} aria-hidden="true">
      <svg
        width={size * (120 / 150)}
        height={size}
        viewBox="0 0 120 150"
        fill="none"
        role="presentation"
      >
        <defs>
          <linearGradient id={`${gradId}-a`} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor="#3FA34D" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
          <linearGradient id={`${gradId}-b`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0%" stopColor="#2F9444" />
            <stop offset="100%" stopColor="#116634" />
          </linearGradient>
          <linearGradient id={`${gradId}-star`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="55%" stopColor="#F9B21D" />
            <stop offset="100%" stopColor="#E08607" />
          </linearGradient>
          <linearGradient id={`${gradId}-trunk`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8B4A24" />
            <stop offset="45%" stopColor="#A4622F" />
            <stop offset="100%" stopColor="#6B3417" />
          </linearGradient>
        </defs>

        {/* ລຳຕົ້ນ */}
        <path d="M52 132 h16 l3 16 h-22 z" fill={`url(#${gradId}-trunk)`} />
        <path d="M44 148 q16 -5 32 0 z" fill="#5A2C13" />

        {/* ສີ່ຊັ້ນຂອງກິ່ງ — ຊັ້ນຄູ່ເຂັ້ມກວ່າ ເພື່ອໃຫ້ເຫັນຄວາມເລິກ */}
        <path d="M 60.0 88.0 L 10.0 138.0 Q 16.2 144.8 22.5 136.6 Q 28.8 145.5 35.0 136.3 Q 41.2 146.9 47.5 136.9 Q 53.8 148.5 60.0 136.1 Q 66.2 147.8 72.5 136.4 Q 78.8 147.0 85.0 135.8 Q 91.2 146.1 97.5 136.9 Q 103.8 145.2 110.0 137.2 Z" fill={`url(#${gradId}-b)`} />
        <path d="M 60.0 66.0 L 19.0 112.0 Q 24.9 118.6 30.7 110.9 Q 36.6 118.9 42.4 111.2 Q 48.3 120.3 54.1 109.9 Q 60.0 121.3 65.9 110.4 Q 71.7 120.7 77.6 110.7 Q 83.4 119.4 89.3 111.3 Q 95.1 117.6 101.0 111.0 Z" fill={`url(#${gradId}-a)`} />
        <path d="M 60.0 46.0 L 28.0 86.0 Q 33.3 91.2 38.7 85.2 Q 44.0 92.8 49.3 83.9 Q 54.7 93.6 60.0 85.0 Q 65.3 94.3 70.7 83.7 Q 76.0 93.0 81.3 84.7 Q 86.7 92.3 92.0 85.3 Z" fill={`url(#${gradId}-b)`} />
        <path d="M 60.0 30.0 L 37.0 62.0 Q 41.6 67.0 46.2 61.1 Q 50.8 68.7 55.4 61.3 Q 60.0 69.7 64.6 60.7 Q 69.2 67.9 73.8 60.5 Q 78.4 66.7 83.0 60.6 Z" fill={`url(#${gradId}-a)`} />

        {/* ພວງມາໄລ: ເສັ້ນຄຳ ແລະ ເສັ້ນລູກປັດແດງ */}
        <path className="lft-garland" d="M34 96 Q60 112 88 94" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.6 5" fill="none" />
        <path className="lft-garland lft-garland-2" d="M26 120 Q60 137 96 118" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.6 5" fill="none" />
        <path d="M41 74 Q60 88 80 72" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.5 4.4" fill="none" />
        <path d="M31 108 Q60 124 92 106" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.5 4.4" fill="none" />

        {/* ລູກບານ */}
        <circle className="lft-bauble lft-bauble-1" cx="46" cy="84"  r="5.2" fill="#E8392E" />
        <circle className="lft-bauble lft-bauble-2" cx="76" cy="78"  r="4.4" fill="#F59E0B" />
        <circle className="lft-bauble lft-bauble-3" cx="37" cy="124" r="5.6" fill="#E8392E" />
        <circle className="lft-bauble lft-bauble-4" cx="84" cy="118" r="5"   fill="#F59E0B" />
        <circle className="lft-bauble lft-bauble-2" cx="62" cy="104" r="4.6" fill="#E8392E" />
        {/* ແສງສະທ້ອນເທິງລູກບານ */}
        <circle cx="44.3" cy="82"   r="1.5" fill="#FFFFFF" opacity="0.55" />
        <circle cx="35.3" cy="122"  r="1.6" fill="#FFFFFF" opacity="0.55" />
        <circle cx="82.4" cy="116"  r="1.4" fill="#FFFFFF" opacity="0.5" />

        {/* ໂບສີແດງ */}
        <g className="lft-bow">
          <path d="M60 60 l-7 -4.5 v9 z" fill="#DC2626" />
          <path d="M60 60 l7 -4.5 v9 z" fill="#B91C1C" />
          <circle cx="60" cy="60" r="2" fill="#F87171" />
        </g>
        <g className="lft-bow lft-bow-2">
          <path d="M92 100 l-6.5 -4 v8 z" fill="#DC2626" />
          <path d="M92 100 l6.5 -4 v8 z" fill="#B91C1C" />
          <circle cx="92" cy="100" r="1.9" fill="#F87171" />
        </g>

        {/* ດາວນ້ອຍລະຍິບ */}
        <path className="lft-spark" d="M70 92 l1.3 2.9 3.1.4-2.3 2.2.6 3.1-2.7-1.5-2.7 1.5.6-3.1-2.3-2.2 3.1-.4z" fill="#FDE68A" />
        <path className="lft-spark lft-spark-2" d="M50 112 l1.1 2.5 2.7.4-2 1.9.5 2.7-2.3-1.3-2.3 1.3.5-2.7-2-1.9 2.7-.4z" fill="#FDE68A" />
        <path className="lft-spark lft-spark-3" d="M78 132 l1 2.3 2.5.3-1.8 1.8.4 2.5-2.1-1.2-2.1 1.2.4-2.5-1.8-1.8 2.5-.3z" fill="#FDE68A" />

        {/* ດາວເທິງຍອດ */}
        <g className="lft-tree-star">
          <path
            d="M60 2 l6.6 13.6 14.9 2.1 -10.8 10.4 2.6 14.8 -13.3 -7 -13.3 7 2.6 -14.8 -10.8 -10.4 14.9 -2.1z"
            fill={`url(#${gradId}-star)`}
          />
          {/* ເຫຼື່ຍມຂອງດາວ ໃຫ້ບໍ່ແປ */}
          <path d="M60 2 l0 36.9 -13.3 7 2.6 -14.8 -10.8 -10.4 14.9 -2.1z" fill="#FFFFFF" opacity="0.18" />
        </g>
      </svg>
    </span>
  )
}

export default ChristmasTree
