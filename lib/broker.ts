// Shared reading of a `broker` doc for the review directory.
//
// Every broker doc is allowed to be half-filled, so nothing here invents a
// value: when a field is missing the helpers return null and the UI shows an
// explicit "not recorded yet" slot. Guessing a spread or a licence number
// would be the one mistake a broker-review site cannot afford — a reader who
// checks a number against the regulator's register and finds it wrong will
// not come back.

import type { Broker, BrokerLicense, BrokerRatingBreakdown } from "@/types"

// ── Countries ───────────────────────────────────────────────────────────────
// Keys match sanity/schemas/broker.ts BROKER_COUNTRIES and /public/flags/*.png.
export const COUNTRY_LAO: Record<string, string> = {
  cy: "ໄຊປຣັສ",
  au: "ອົດສະຕຣາລີ",
  gb: "ອັງກິດ",
  bz: "ເບລີສ",
  sc: "ເຊເຊວ",
  cw: "ກືຣາເຊົາ",
  ky: "ໝູ່ເກາະເຄແມນ",
  za: "ອາຟຣິກາໃຕ້",
  vu: "ວານົວຕູ",
  vg: "ໝູ່ເກາະເວີຈິນ (ອັງກິດ)",
  vc: "ເຊນວິນເຊນ ແລະ ເກຣນາດີນ",
  mu: "ມົຣິຊຽສ",
  us: "ສະຫະລັດ",
  jp: "ຍີ່ປຸ່ນ",
  ch: "ສະວິດເຊີແລນ",
  nz: "ນິວຊີແລນ",
  ca: "ການາດາ",
  sg: "ສິງກະໂປ",
  id: "ອິນໂດເນເຊຍ",
  km: "ໂຄໂມໂຣສ",
  hk: "ຮ່ອງກົງ",
  ae: "ສະຫະລັດອາຣັບເອມິເຣດ",
  bs: "ບາຮາມາສ",
  mh: "ໝູ່ເກາະມາແຊວ",
  pa: "ປານາມາ",
}

export function countryName(code?: string): string | null {
  if (!code) return null
  return COUNTRY_LAO[code.toLowerCase()] ?? null
}

/** Null when we have no flag for the code, so callers render the row without one. */
export function flagSrc(code?: string): string | null {
  if (!code) return null
  const c = code.toLowerCase()
  return COUNTRY_LAO[c] ? `/flags/${c}.png` : null
}

// ── Licences ────────────────────────────────────────────────────────────────
export type NormalisedLicense = {
  regulator: string
  country: string | null
  countryCode: string | null
  flag: string | null
  licenseNo: string | null
  entity: string | null
  isRepresentative: boolean
}

/**
 * Prefers the structured `licenses[]`. Falls back to the legacy
 * `regulation` string / `regulators[]` so a doc nobody has migrated yet still
 * shows its regulators — just without a flag or a checkable number.
 */
export function licensesOf(broker: Broker): NormalisedLicense[] {
  const structured = (broker.licenses ?? []).filter(
    (l: BrokerLicense | null): l is BrokerLicense => Boolean(l && (l.regulator || l.licenseNo)),
  )
  if (structured.length > 0) {
    return structured.map((l) => ({
      regulator: (l.regulator ?? "").trim() || "—",
      country: countryName(l.country),
      countryCode: l.country?.toLowerCase() ?? null,
      flag: flagSrc(l.country),
      licenseNo: l.licenseNo?.trim() || null,
      entity: l.entity?.trim() || null,
      isRepresentative: Boolean(l.isRepresentative),
    }))
  }

  const legacy =
    broker.regulators && broker.regulators.length > 0
      ? broker.regulators
      : (broker.regulation ?? "")
          .split(/[,·]/)
          .map((x) => x.trim())
          .filter(Boolean)

  return legacy.map((name) => ({
    regulator: name,
    country: null,
    countryCode: null,
    flag: null,
    licenseNo: null,
    entity: null,
    isRepresentative: false,
  }))
}

// ── Numbers ─────────────────────────────────────────────────────────────────
/**
 * `minDeposit` is a legacy free-text string ("31", "$31", "31 USD"); the
 * sortable value lives in `minDepositUsd`. Sorting and filtering must never
 * fall back to the string, so this returns null rather than NaN.
 */
export function minDepositUsd(broker: Broker): number | null {
  if (typeof broker.minDepositUsd === "number") return broker.minDepositUsd
  const digits = (broker.minDeposit ?? "").replace(/[^0-9.]/g, "")
  if (!digits) return null
  const n = Number(digits)
  return Number.isFinite(n) ? n : null
}

export function minDepositLabel(broker: Broker): string | null {
  const n = minDepositUsd(broker)
  return n === null ? null : `$${n}`
}

/**
 * Spread ຂອງ EURUSD, ນັບເປັນ point.
 *
 * ເຈົ້າຂອງກຳນົດ 4 ທັນວາ 2026: ສອງຄູ່ໃຊ້ໜ່ວຍດຽວກັນ ຄື point ບໍ່ແມ່ນ pip —
 * ຕົວເລກທີ່ເກັບໄວ້ຈຶ່ງເປັນຕົວເລກດຽວກັບທີ່ວັດຈາກບັນຊີ ບໍ່ຕ້ອງປ່ຽນໜ່ວຍໃນຫົວ.
 */
export function spreadLabel(broker: Broker): string | null {
  if (typeof broker.spreadFrom !== "number") return null
  return `${broker.spreadFrom} point`
}

/**
 * Spread ຂອງຄຳ, ນັບເປັນ point — ບໍ່ແມ່ນ pip.
 *
 * ສອງຄູ່ນີ້ວັດຄົນລະໜ່ວຍເພາະໜ້າເວັບຕ້ອງອ່ານໄດ້ຄືກັບທີ່ເທຣດເດີເວົ້າກັນຈິງ:
 * EURUSD ເວົ້າເປັນ pip · ຄຳເວົ້າເປັນ point.
 */
export function goldSpreadLabel(broker: Broker): string | null {
  if (typeof broker.spreadGoldPoint !== "number") return null
  return `${broker.spreadGoldPoint} point`
}

/** ຊ່ວງຂ່າວ: ລົດ Leverage ຫຼືບໍ່ — ປະວ່າງໄວ້ເມື່ອຍັງບໍ່ໄດ້ຢືນຢັນ. */
export function newsLeverageLabel(broker: Broker): string | null {
  if (typeof broker.newsLeverageCut !== "boolean") return null
  return broker.newsLeverageCut ? "ລົດ Leverage" : "ບໍ່ລົດ Leverage"
}

/** Years in business, or null when the founding year is missing or absurd. */
export function brokerAge(broker: Broker, now = new Date()): number | null {
  const y = broker.founded
  if (typeof y !== "number") return null
  const age = now.getFullYear() - y
  return age >= 0 && age < 100 ? age : null
}

// ── Scores ──────────────────────────────────────────────────────────────────
export const SCORE_ROWS: { key: keyof BrokerRatingBreakdown; label: string }[] = [
  { key: "stability", label: "ຄວາມໝັ້ນຄົງ" },
  { key: "deposit", label: "ການຝາກ-ຖອນ" },
  { key: "spread", label: "Spread" },
  { key: "support", label: "Support" },
  { key: "promotion", label: "ໂປຣໂມຊັ່ນ" },
]

/**
 * Graded 5→1, the shape a review-distribution block uses. Colours differ in
 * lightness as well as hue so the ranking survives colour-blind vision and
 * greyscale printing.
 */
export function gradeColor(v: number): string {
  if (v >= 4.5) return "#047857"
  if (v >= 3.5) return "#65A30D"
  if (v >= 2.5) return "#CA8A04"
  if (v >= 1.5) return "#EA580C"
  return "#DC2626"
}

/**
 * The ink to put on top of gradeColor(v).
 *
 * White fails WCAG AA on three of the five grades — 3.09:1 on the lime,
 * 2.4:1 on the amber — and the score chip is the one element on these pages
 * that is pure colour carrying a number. Darkening the fills would fix it but
 * flatten the lightness ramp, and that ramp is the whole reason the grades
 * survive greyscale and colour-blind vision. So the fills stay and the text
 * flips instead.
 *
 * Measured against gradeColor(v): #047857 + white 4.83:1 · #65A30D + ink
 * 5.88:1 · #CA8A04 + ink 6.17:1 · #EA580C + ink 5.09:1 · #DC2626 + white
 * 4.83:1. All clear the 4.5:1 floor these chips need at 12-15px bold.
 */
export function gradeInk(v: number): string {
  if (v >= 4.5) return "#FFFFFF"
  if (v < 1.5) return "#FFFFFF"
  return "#14160F"
}

export function scoreWord(rating?: number): string {
  const v = rating ?? 0
  if (v >= 4.5) return "ດີເລີດ"
  if (v >= 4) return "ດີຫຼາຍ"
  if (v >= 3) return "ດີ"
  if (v >= 2) return "ພໍໃຊ້"
  return "ຕ້ອງລະວັງ"
}

/**
 * Sanity hands back a null for an array item that was added and never filled,
 * so every read of a broker's arrays goes through a filter first. Skipping it
 * crashes the whole page render on one empty row in Studio.
 */
export function depositMethodsOf(broker: Broker) {
  return (broker.depositMethods ?? []).filter(
    (m): m is NonNullable<typeof m> => Boolean(m),
  )
}

export function faqOf(broker: Broker) {
  return (broker.faq ?? []).filter(
    (f): f is { q: string; a: string } => Boolean(f && f.q && f.a),
  )
}

export function textList(xs?: (string | null)[]): string[] {
  return (xs ?? []).filter((x): x is string => Boolean(x && x.trim()))
}

/** Lao bank support, as the three states the UI distinguishes. */
export type LaoDepositState = "full" | "partial" | "none"

export function laoDepositState(broker: Broker): LaoDepositState {
  if (broker.laoDeposit) return "full"
  const methods = depositMethodsOf(broker)
  const hasLak = methods.some((m) => (m.currency ?? "").toUpperCase().includes("LAK"))
  if (hasLak) return "full"
  const hasBank = methods.some((m) => /bank|ທະນາຄານ/i.test(m.name ?? ""))
  return hasBank ? "partial" : "none"
}

/**
 * Whether the Lao-bank line should read as a win — green, bold.
 *
 * Both "full" and "partial" are a yes: either way the reader can fund the
 * account from their own Lao bank, and only the currency differs. Green was
 * reserved for "full" at first, which left "ສະເພາະ USD" looking like a failure
 * next to a broker that cannot take a Lao bank transfer at all.
 */
export const LAO_DEPOSIT_OK: Record<LaoDepositState, boolean> = {
  full: true,
  partial: true,
  none: false,
}

export const LAO_DEPOSIT_LABEL: Record<LaoDepositState, string> = {
  full: "ຝາກເງິນກີບໄດ້",
  partial: "ຝາກໄດ້ສະເພາະ USD",
  none: "ຝາກຜ່ານທະນາຄານລາວບໍ່ໄດ້",
}

/**
 * The same three states, short enough to sit on one line beside the deposit
 * and leverage figures at 390px. The long form wrapped, which made rows
 * different heights and broke the rhythm of the list.
 */
export const LAO_DEPOSIT_SHORT: Record<LaoDepositState, string> = {
  full: "ຝາກກີບໄດ້",
  partial: "ສະເພາະ USD",
  none: "ບໍ່ຮອງຮັບກີບ",
}

/** Whether a Lao reader can fund this account with crypto. */
export function hasCryptoDeposit(broker: Broker): boolean {
  return depositMethodsOf(broker).some((m) =>
    /crypto|usdt|usdc|bitcoin|btc/i.test(`${m.name ?? ""} ${m.currency ?? ""}`),
  )
}

/**
 * The deposit line for a broker row: what it says, and how it should look.
 *
 * "ບໍ່ຮອງຮັບກີບ" is true but it is a dead end — it tells a Lao reader what
 * they cannot do and stops there, which is the moment they close the row.
 * When the broker takes crypto, the useful sentence is the way in, so that
 * is what the row says, in amber: not the green of a Lao bank transfer,
 * because it is a different errand, but not a strikethrough either.
 *
 * It is read off the deposit methods rather than hard-coded against the
 * "none" state, so a broker that genuinely has no route for a Lao reader
 * still says so plainly instead of being promised a wallet it does not take.
 */
export type DepositTone = "ok" | "crypto" | "none"

export function laoDepositLine(broker: Broker): { text: string; tone: DepositTone } {
  const state = laoDepositState(broker)
  if (LAO_DEPOSIT_OK[state]) return { text: LAO_DEPOSIT_SHORT[state], tone: "ok" }
  if (hasCryptoDeposit(broker)) return { text: "ຝາກ crypto ໄດ້", tone: "crypto" }
  return { text: LAO_DEPOSIT_SHORT[state], tone: "none" }
}

/** Matching classes, so every row that shows the line colours it the same way. */
export const DEPOSIT_TONE_CLASS: Record<DepositTone, string> = {
  ok: "font-semibold text-ok-ink dark:text-ok",
  crypto: "font-semibold text-warn-ink dark:text-warn",
  none: "",
}

/**
 * Where a "ສະໝັກ" button should point. `registerUrl` is the affiliate link;
 * `affiliateUrl` is the plain homepage. Falling back to `website` keeps a
 * half-filled doc clickable instead of rendering a dead button.
 */
export function registerHref(broker: Broker): string | null {
  return broker.registerUrl || broker.affiliateUrl || broker.website || null
}

export function sortBrokers(list: Broker[], sort: "rank" | "rating" | "minDep"): Broker[] {
  const copy = [...list]
  if (sort === "rating") {
    copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  } else if (sort === "minDep") {
    // Brokers with no recorded minimum sink to the bottom rather than
    // pretending to be the cheapest.
    copy.sort((a, b) => (minDepositUsd(a) ?? Infinity) - (minDepositUsd(b) ?? Infinity))
  } else {
    copy.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
  }
  return copy
}
