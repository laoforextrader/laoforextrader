"use client"

// The little tree that stands next to LFT in the navbar through December.
//
// Drawn as SVG rather than shipped as an image: it is 20px wide, it has to
// stay crisp on every screen, and at this size a PNG costs more bytes than
// the markup. It also means the baubles can blink without a sprite sheet.
//
// Motion is CSS only — no timer, no state, nothing React re-renders. The
// whole thing is inert under prefers-reduced-motion: a decoration is the
// first thing that should stop moving for a reader who asked for less of it,
// and the tree still reads as a tree when it is still.

export function ChristmasTree({ className = "" }: { className?: string }) {
  return (
    <span
      className={`lft-tree inline-flex shrink-0 ${className}`}
      aria-hidden="true"
      title="ສຸກສັນວັນຄຣິສມາສ"
    >
      <svg width="20" height="24" viewBox="0 0 20 24" fill="none" role="presentation">
        {/* ດາວ */}
        <path
          className="lft-tree-star"
          d="M10 1.2l1.05 2.2 2.4.33-1.75 1.68.43 2.37L10 6.66 7.87 7.78l.43-2.37L6.55 3.73l2.4-.33L10 1.2z"
          fill="#FBBF24"
        />
        {/* ໃບໄມ້ສາມຊັ້ນ */}
        <path d="M10 6.2l3.6 4.6H6.4L10 6.2z" fill="#15803D" />
        <path d="M10 9.4l4.5 5.1H5.5L10 9.4z" fill="#16A34A" />
        <path d="M10 12.9l5.4 5.8H4.6L10 12.9z" fill="#22C55E" />
        {/* ລຳຕົ້ນ */}
        <rect x="8.7" y="18.7" width="2.6" height="3.4" rx="0.6" fill="#92400E" />
        {/* ລູກບານ */}
        <circle className="lft-bauble lft-bauble-1" cx="8.4"  cy="10.2" r="0.95" fill="#EF4444" />
        <circle className="lft-bauble lft-bauble-2" cx="11.7" cy="13.4" r="0.95" fill="#38BDF8" />
        <circle className="lft-bauble lft-bauble-3" cx="7.6"  cy="16.6" r="0.95" fill="#FBBF24" />
        <circle className="lft-bauble lft-bauble-4" cx="12.2" cy="17.2" r="0.95" fill="#F472B6" />
      </svg>
    </span>
  )
}

export default ChristmasTree
