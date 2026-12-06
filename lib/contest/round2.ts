// Round 2 of the demo trading contest — registration opens Monday 7 December.
//
// This lives in code rather than in the Sanity `contest` document on purpose:
// the round-2 document does not exist yet, and the owner wants the countdown
// and the sign-up button up now, before the round itself is created.
//
// One date, one place. When the round-2 document does land in Sanity, delete
// this file and read `registerOpenAt` off that document instead.
//
// The offset is written out as +07:00 so the intent cannot be misread: the
// round opens at 08:00 in Vientiane, not on a broker server and not in UTC.
//
// Eight in the morning, not midnight: the owner has to be awake to answer the
// people signing up. A round that opens while nobody is watching spends its
// first eight hours with no one to approve an account or answer a question,
// and those are the hours when every seat goes.

export const ROUND2_OPEN_AT =
  process.env.NEXT_PUBLIC_ROUND2_OPEN_AT || "2026-12-07T08:00:00+07:00"

/**
 * How early the teaser appears, counted back from the end of the round that is
 * running. The owner's rule: while the contest is still being fought, the box
 * says registration is closed; near the finish it turns into a countdown.
 *
 * Falling back to days-before-opening keeps the teaser working if a round ever
 * reaches this component without an end date.
 */
export const ROUND2_TEASE_BEFORE_END_DAYS = 3
export const ROUND2_TEASE_FALLBACK_DAYS = 5

const DAY = 86_400_000

export type Round2Phase =
  /** Nothing to say yet — the round in progress owns the box. */
  | "far"
  /** Opening is close. Countdown shows, the button is not live yet. */
  | "tease"
  /** The moment has passed. The way in is open. */
  | "open"

export function round2Phase(endAt?: string, now: number = Date.now()): Round2Phase {
  const open = Date.parse(ROUND2_OPEN_AT)
  if (!Number.isFinite(open)) return "far"
  if (now >= open) return "open"
  const end = endAt ? Date.parse(endAt) : NaN
  const from = Number.isFinite(end)
    ? end - ROUND2_TEASE_BEFORE_END_DAYS * DAY
    : open - ROUND2_TEASE_FALLBACK_DAYS * DAY
  return now >= from ? "tease" : "far"
}

/** True once the opening moment has passed. Call it, don't cache it. */
export function round2Open(now: number = Date.now()): boolean {
  return round2Phase(undefined, now) === "open"
}

// Strings for the round-2 strip, in the site's three languages.
//
// They are here and not in `lib/contest/i18n.ts` so that one date and the
// words that go with it stay together: whoever changes the date is the person
// who has to check the wording still reads true.

export type Round2Copy = {
  tag: string
  title: string
  note: string
  opensIn: string
  openNow: string
  register: string
  notYet: string
  d: string; h: string; m: string; s: string
}

export const ROUND2: Record<"en" | "th" | "lo", Round2Copy> = {
  en: {
    tag: "Round 2",
    title: "Registration opens 7 December, 8am",
    note: "Come back when the clock runs out — the seats go the same morning.",
    opensIn: "opens in",
    openNow: "open now",
    register: "Register",
    notYet: "Registration is not open yet",
    d: "d", h: "h", m: "m", s: "s",
  },
  th: {
    tag: "รอบ 2",
    title: "เปิดรับลงทะเบียน 7 ธันวาคม 8:00 น.",
    note: "กลับมาเมื่อหมดเวลา — ที่นั่งเปิดให้จองเช้าวันเดียวกัน",
    opensIn: "เปิดในอีก",
    openNow: "เปิดรับแล้ว",
    register: "ลงทะเบียน",
    notYet: "ยังไม่เปิดรับลงทะเบียน",
    d: "วัน", h: "ชม", m: "นาที", s: "วิ",
  },
  lo: {
    tag: "ຮອບ 2",
    title: "ເປີດຮັບລົງທະບຽນ 7 ທັນວາ 8 ໂມງເຊົ້າ",
    note: "ກັບມາເມື່ອໝົດເວລາ — ບ່ອນນັ່ງເປີດໃຫ້ຈອງເຊົ້າມື້ດຽວກັນ",
    opensIn: "ເປີດໃນອີກ",
    openNow: "ເປີດຮັບແລ້ວ",
    register: "ລົງທະບຽນ",
    notYet: "ຍັງບໍ່ທັນເປີດຮັບລົງທະບຽນ",
    d: "ມື້", h: "ຊມ", m: "ນາທີ", s: "ວິ",
  },
}
