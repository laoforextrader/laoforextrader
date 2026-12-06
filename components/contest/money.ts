// Number formatting shared by the live board and the results page.
//
// Pulled out of ContestHome so the two pages cannot drift: a figure that
// reads "+67,756 ¢ / +$678" on the leaderboard has to read the same on the
// podium, and the moment each page carries its own copy of these they stop
// agreeing on the day somebody fixes one of them.
//
// Fixed locale on both sides. `undefined` means "whatever this machine is set
// to", and the renderer and the reader are never the same machine.

export const money = (v?: number, currency?: string) => {
  if (typeof v !== "number") return "—"
  const n = v.toLocaleString("en-US", { maximumFractionDigits: 0 })
  return currency === "USD" ? `$${n}` : currency === "cent" ? `${n}¢` : n
}

export const round0 = (v?: number) =>
  typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: 0 }) : "—"

export const signed0 = (v?: number) =>
  typeof v === "number" ? (v >= 0 ? "+" : "") + round0(v) : "—"

//  Every figure on the board carries its unit — a row read on its own is
//  ambiguous when only the column head says what the number is. As a symbol
//  against the number, not the word after it: "USD" on every figure of every
//  row was the widest thing in the table, and the drawdown had nowhere to go.
//
//  The sign stays outermost, the way money is written: "-$1,234", not "$-1,234".
const UNIT: Record<string, string> = { USD: "$", cent: "¢" }

export const withUnit = (text: string, currency?: string) => {
  const u = currency ? UNIT[currency] : ""
  if (!u) return text
  if (u === "¢") return `${text}${u}`
  const sign = /^[+-]/.test(text) ? text[0] : ""
  return `${sign}${u}${sign ? text.slice(1) : text}`
}

//  The real money behind a cent-account number.
//
//  A contest account is usually "Standard Cent", so the figure the EA reports
//  is in cents: 67,152 on the board is 671.52 US dollars. Showing it with no
//  unit would overstate the account a hundredfold, and the prizes are quoted
//  in dollars — see section T of EA-FINDINGS-LOG for the whole trap.
const USD_PER_UNIT: Record<string, number> = { USD: 1, cent: 0.01 }

export const usd0 = (v?: number, currency?: string) => {
  const k = currency ? USD_PER_UNIT[currency] : undefined
  if (typeof v !== "number" || !k || k === 1) return null
  const d = v * k
  return (d >= 0 ? "+$" : "-$") + Math.abs(d).toLocaleString("en-US", { maximumFractionDigits: 0 })
}

export const cur0 = (v?: number, currency?: string) =>
  typeof v !== "number" ? "—" : withUnit(round0(v), currency)

export const curSigned0 = (v?: number, currency?: string) =>
  typeof v !== "number" ? "—" : withUnit(signed0(v), currency)

export const pad = (n: number) => String(n).padStart(2, "0")
