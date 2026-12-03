"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { DICT, LANGS, LANG_LABEL, loc, pickLang, shortDay, shortDayTime, type Lang } from "@/lib/contest/i18n"
import Round2Strip, { useRound2Phase } from "@/components/contest/Round2Strip"
import type { BoardRow, Contest, ContestLimits } from "@/lib/contest/store"
import { Trophy, Medal, Clock, Users, Chart, Gift, Info, Arrow, CandleBand } from "@/components/contest/icons"
import { ContestAvatar, resolveAvatar, type AvatarDef } from "@/components/contest/avatars"
import Flag from "@/components/contest/Flag"
import Sponsors from "@/components/contest/Sponsors"

// The public face of a round.
//
// Shape follows what trading contests actually do: the prize money is the
// headline, the top three get a podium of their own, and everything a
// contestant has to DO lives on the registration page instead of here. This
// page is for the person deciding whether to enter, and for everyone
// watching once the round is running.
//
// Gold appears only on prize money and rank one. It is not decoration — the
// instrument is XAUUSD — and keeping it to those two places stops it
// becoming a theme.

const POLL_MS = 30_000

function useCountdown(to?: string) {
  // Starts at null on purpose. A clock rendered on the server is already
  // wrong by the time it reaches the browser, and React treats that one
  // differing digit as a hydration failure: it throws away the whole server
  // tree, re-renders from scratch, and resets <html class="dark"> that
  // ThemeScript had set before paint — which is how this page, and only this
  // page, used to come up light for a reader who had chosen dark.
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    if (!to) return
    const tick = () => setLeft(Date.parse(to) - Date.now())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [to])
  if (!to || left === null || !Number.isFinite(left) || left <= 0) return null
  const s = Math.floor(left / 1000)
  return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 }
}

// Fixed locale, both sides. `undefined` means "whatever this machine is set
// to", and the renderer and the reader are never the same machine.
const money = (v?: number, currency?: string) => {
  if (typeof v !== "number") return "—"
  const n = v.toLocaleString("en-US", { maximumFractionDigits: 0 })
  return currency === "USD" ? `$${n}` : currency === "cent" ? `${n}¢` : n
}
const round0 = (v?: number) =>
  typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: 0 }) : "—"
//  Every figure on the board carries its unit, written after the number the
//  way a person says it: "100,000 USD". Owner's call — a unit in the column
//  head alone leaves each row ambiguous once a row is read on its own.
const UNIT: Record<string, string> = { USD: "USD", cent: "¢" }
const withUnit = (text: string, currency?: string) => {
  const u = currency ? UNIT[currency] : ""
  return u ? `${text} ${u}` : text
}
//  The real money behind a cent-account number.
//
//  Every contest account is "Standard Cent", so the figure the EA reports is
//  in cents: 67,152 on the board is 671.52 US dollars. Showing it with no
//  unit would overstate the account a hundredfold, and the prizes are quoted
//  in dollars - see section T of EA-FINDINGS-LOG for the whole trap.
const USD_PER_UNIT: Record<string, number> = { USD: 1, cent: 0.01 }
const usd0 = (v?: number, currency?: string) => {
  const k = currency ? USD_PER_UNIT[currency] : undefined
  if (typeof v !== "number" || !k || k === 1) return null
  const d = v * k
  return (d >= 0 ? "+$" : "-$") + Math.abs(d).toLocaleString("en-US", { maximumFractionDigits: 0 })
}
const cur0 = (v?: number, currency?: string) =>
  typeof v !== "number" ? "—" : withUnit(round0(v), currency)
const curSigned0 = (v?: number, currency?: string) =>
  typeof v !== "number" ? "—" : withUnit(signed0(v), currency)
const signed0 = (v?: number) =>
  typeof v === "number" ? (v >= 0 ? "+" : "") + round0(v) : "—"
const pad = (n: number) => String(n).padStart(2, "0")

/**
 * One animal mark per contestant, and never the same one twice.
 *
 * A mark somebody picked is theirs. The rest are derived from the MT5 login,
 * which is stable, and nudged along when two of them land on the same animal
 * — two identical foxes on one board would be worse than the plain text this
 * replaced.
 */
function avatarMap(rows: BoardRow[]): Map<string, AvatarDef> {
  const taken = new Set<string>()
  const out = new Map<string, AvatarDef>()
  // Chosen marks are claimed first, so a derived one never takes a seat that
  // a contestant asked for.
  for (const r of rows) {
    if (r.avatar) {
      const def = resolveAvatar(r.avatar, r.mtLogin)
      out.set(r._id, def); taken.add(def.id)
    }
  }
  for (const r of rows) {
    if (out.has(r._id)) continue
    const def = resolveAvatar(undefined, r.mtLogin || r._id, taken)
    out.set(r._id, def); taken.add(def.id)
  }
  return out
}

/** Rank 1-3 carry a cup; everyone else carries their number. */
function RankMark({ place }: { place: number }) {
  if (place === 1) return <span className="inline-flex text-[15px] text-gold"><Trophy /></span>
  if (place === 2) return <span className="inline-flex text-[15px] text-bk-muted"><Medal /></span>
  if (place === 3) return <span className="inline-flex text-[15px] text-[#c08a52]"><Medal /></span>
  return <span className="font-mono text-[12px] font-semibold tabular-nums text-bk-muted">{place}</span>
}

function Podium({ rows: all, marks, currency }: { rows: BoardRow[]; marks: Map<string, AvatarDef>; currency?: string }) {
  //  Only entries in the running stand on the podium. Without this an entry
  //  that broke the drawdown limit could take third place on the strength of
  //  a number the rules already disqualified.
  const rows = all.filter(r => r.ok !== false)
  if (rows.length < 3) return null
  const cell = (r: BoardRow, place: 1 | 2 | 3) => (
    <div
      className={
        place === 1
          ? "rounded-t-bk border border-b-2 border-gold-line border-b-gold bg-gradient-to-b from-gold-soft to-bk-surface px-2.5 py-5 text-center"
          : "rounded-t-bk border border-b-2 border-bk-line bg-bk-surface px-2.5 py-3.5 text-center"
      }
    >
      <span
        className={`inline-flex ${place === 1 ? "text-[26px] text-gold" : place === 2 ? "text-[22px] text-bk-muted" : "text-[22px] text-[#c08a52]"}`}
      >
        {place === 1 ? <Trophy /> : <Medal />}
      </span>
      <div className="mt-1 flex items-center justify-center gap-1.5">
        {marks.get(r._id) && <ContestAvatar def={marks.get(r._id)!} size={place === 1 ? 26 : 22} />}
        <Flag value={r.country} size={14} fallback="LA" />
      </div>
      <div className="truncate text-[13px] font-semibold">{r.displayName}</div>
      <div className="font-mono text-[10.5px] tabular-nums text-bk-muted">{cur0(r.equity, currency)}</div>
      <div
        className={`mt-1.5 font-mono font-bold tabular-nums ${(r.profit ?? 0) >= 0 ? "text-ok" : "text-bad"} ${place === 1 ? "text-[19px]" : "text-[16px]"}`}
      >
        {curSigned0(r.profit, currency)}
      </div>
    </div>
  )
  return (
    <div className="mb-4 grid grid-cols-3 items-end gap-2">
      {cell(rows[1], 2)}
      {cell(rows[0], 1)}
      {cell(rows[2], 3)}
    </div>
  )
}

/**
 * The board.
 *
 * Everyone is in the table, first place included: the podium above is the
 * headline, not the top of the list, and a reader who scrolled past it should
 * not have to count upwards to work out who is third. Ranks 1-3 carry their
 * cup in the row as well.
 *
 * Equity and Balance both have a column, and Equity is the one that decides
 * the contest — a contestant holding a basket forty levels deep has a healthy
 * balance and has not made that money yet. Until Friday closes, the gap
 * between the two columns IS the floating loss, which is the number this
 * whole system lives or dies by.
 */
function Board({ rows, t, slug, currency, limits }:
  { rows: BoardRow[]; t: any; slug: string; currency?: string; limits?: ContestLimits }) {
  if (!rows.length) {
    return (
      <p className="rounded-bk border border-dashed border-bk-line bg-bk-sunken p-4 text-[12.5px] text-bk-muted">
        {t.noEntries}
      </p>
    )
  }
  const marks = avatarMap(rows)
  const ddLim = limits?.ddLimitPct
  //  A full bar means "at the round's limit". With no limit set, keep the old
  //  scale where half the account fills it.
  const ddScale = (typeof ddLim === "number" && ddLim > 0) ? 100 / ddLim : 2
  return (
    <>
      <Podium rows={rows} marks={marks} currency={currency} />
      {/* The rule, where the numbers are - not only on the rules page. */}
      {typeof ddLim === "number" && ddLim > 0 && (
        <p className="mb-3 rounded-bk border border-bk-line bg-bk-sunken px-3 py-2 text-[11.5px] text-bk-muted">
          <b className="text-bk-fg">{t.ruleHead}:</b> {t.ruleProfit}
          {" — "}{t.ruleDd} <b className="text-bk-fg">{ddLim}%</b>
          {(limits?.minTradeDays || limits?.minTrades) && <>
            {" "}{t.ruleMin}{" "}
            {limits?.minTradeDays ? <b className="text-bk-fg">{limits.minTradeDays} {t.ruleDays}</b> : null}
            {limits?.minTradeDays && limits?.minTrades ? " / " : ""}
            {limits?.minTrades ? <b className="text-bk-fg">{limits.minTrades} {t.ruleOrders}</b> : null}
          </>}
        </p>
      )}
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="text-left text-[10.5px] uppercase tracking-[0.07em] text-bk-muted">
            <th className="w-7 pb-2.5 pr-2 font-semibold">#</th>
            <th className="pb-2.5 pr-2 font-semibold">{t.trader}</th>
            <th className="pb-2.5 pr-2 text-right font-semibold">{t.equity}</th>
            <th className="hidden pb-2.5 pr-2 text-right font-semibold sm:table-cell">{t.balance}</th>
            <th className="pb-2.5 text-right font-semibold">{t.profit}</th>
            <th className="hidden pb-2.5 pl-2 text-right font-semibold sm:table-cell">%</th>
            <th className="hidden pb-2.5 pl-2 text-right font-semibold sm:table-cell">{t.drawdown}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            //  A row that misses a criterion is not in the running, so it does
            //  not take a place off anyone who is. Ranked rows are already
            //  first in the array (see rankBoard).
            const out = r.ok === false
            const place = out ? 0 : i + 1
            const tone = (r.profit ?? 0) >= 0 ? "text-ok" : "text-bad"
            const def = marks.get(r._id)
            // The floating part of the account, which is what separates a
            // contestant who has banked a lead from one who is holding it.
            const float = typeof r.equity === "number" && typeof r.balance === "number"
              ? r.equity - r.balance : null
            const ddOver = (r.why ?? []).includes("dd")
            return (
              <tr key={r._id} className={`border-t border-bk-line ${place <= 3 ? "bg-bk-sunken/40" : ""}`}>
                <td className="py-2.5 pr-2 text-center"><RankMark place={place} /></td>
                <td className="py-2.5 pr-2">
                  <span className="flex items-center gap-2">
                    {def && <ContestAvatar def={def} size={26} className="shrink-0" />}
                    <span className="min-w-0">
                      <Link href={`/contest/${slug}/${r.mtLogin}`} className="flex items-center gap-1.5 font-semibold hover:text-accent">
                        <Flag value={r.country} size={14} fallback="LA" />
                        <span className="truncate">{r.displayName}</span>
                      </Link>
                      <span className="block font-mono text-[10.5px] text-bk-muted">#{r.mtLogin}</span>
                      {/* The whole point of the criteria: someone reading the
                          board must see WHY a big number is not winning. */}
                      {out && (
                        <span className="block text-[10.5px] font-bold text-bad">
                          {t.notEligible}
                          <span className="font-normal text-bk-muted">
                            {" · "}
                            {(r.why ?? []).map(k =>
                              k === "dd" ? `${t.ddOver} ${limits?.ddLimitPct}%`
                              : k === "trades" ? `${t.fewTrades} (${r.trades ?? 0}/${limits?.minTrades})`
                              : `${t.fewDays} (${r.tradeDays ?? 0}/${limits?.minTradeDays})`
                            ).join(" · ")}
                          </span>
                        </span>
                      )}
                      {r.status === "blown" && <span className="text-[10.5px] font-bold text-bad">{t.blown}</span>}
                      {r.status === "flagged" && <span className="text-[10.5px] font-bold text-warn">{t.flagged}</span>}
                      {r.status === "approved" && !r.lastSeen && <span className="text-[10.5px] text-bk-muted">{t.waitingEa}</span>}
                    </span>
                  </span>
                </td>
                <td className="py-2.5 pr-2 text-right font-mono font-semibold tabular-nums">
                  {cur0(r.equity, currency)}
                  {/* Only when it is worth saying: a basket being carried. */}
                  {float !== null && Math.abs(float) >= 1 && (
                    <span className={`block text-[10px] font-normal ${float >= 0 ? "text-ok" : "text-bad"}`}>
                      {signed0(float)} {t.floating}
                    </span>
                  )}
                </td>
                <td className="hidden py-2.5 pr-2 text-right font-mono tabular-nums text-bk-muted sm:table-cell">
                  {cur0(r.balance, currency)}
                </td>
                <td className={`py-2.5 text-right font-mono font-semibold tabular-nums ${tone}`}>
                  {curSigned0(r.profit, currency)}
                  {/* The dollar value of the same number, for a cent account. */}
                  {usd0(r.profit, currency) && (
                    <span className="block text-[10px] font-normal text-bk-muted">{usd0(r.profit, currency)}</span>
                  )}
                </td>
                <td className={`hidden py-2.5 pl-2 text-right font-mono tabular-nums sm:table-cell ${tone}`}>
                  {typeof r.profitPct === "number" ? r.profitPct.toFixed(1) : "\u2014"}
                </td>
                {/* Red once the round's own limit is passed. The bar is drawn
                    against that limit, so a full bar means "at the line" and
                    not an arbitrary half of the account. */}
                <td className={`hidden py-2.5 pl-2 text-right font-mono tabular-nums sm:table-cell ${ddOver ? "font-semibold text-bad" : "text-bk-muted"}`}>
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <span className="block h-[3px] w-10 overflow-hidden rounded-sm bg-bk-line">
                      <span className={`block h-full ${ddOver ? "bg-bad" : "bg-bk-muted"}`}
                            style={{ width: `${Math.min(100, Math.max(0, (r.maxDDPct ?? 0) * ddScale))}%` }} />
                    </span>
                    {typeof r.maxDDPct === "number" ? `${r.maxDDPct.toFixed(1)}%` : "\u2014"}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

export default function ContestHome({
  contest, rows, entries, archive, myCode, children,
}: {
  contest: Contest
  rows: BoardRow[]
  entries: number
  archive: Array<{ slug: string; title: string; status: string }>
  myCode: string | null
  /** The site's own CTA cards, rendered on the server and passed through. */
  children?: React.ReactNode
}) {
  // Same reason as the countdown: localStorage does not exist on the server,
  // so reading it during the first render makes every string on the page
  // differ for anyone who had picked EN or ไทย. Pick it up right after mount.
  const [lang, setLang] = useState<Lang>("lo")
  useEffect(() => {
    try { setLang(pickLang(localStorage.getItem("semi.lang"))) } catch {}
  }, [])
  const [board, setBoard] = useState(rows)
  const t = DICT[lang]

  useEffect(() => {
    if (contest.status !== "live") return
    const id = setInterval(async () => {
      try {
        const r = await fetch(`/api/contest/board?slug=${contest.slug}`, { cache: "no-store" })
        if (!r.ok) return
        const j = await r.json()
        if (Array.isArray(j.rows)) setBoard(j.rows)
      } catch { /* a dropped poll just means the next one carries it */ }
    }, POLL_MS)
    return () => clearInterval(id)
  }, [contest.status, contest.slug])

  const seats = contest.maxEntries ?? 0
  const seatsLeft = seats > 0 ? Math.max(0, seats - entries) : null
  const full = seatsLeft === 0
  const canRegister = contest.status === "register" && !full
  const perks = contest.earlyBirdCount ?? 0
  const perksLeft = Math.max(0, perks - entries)

  const cd = useCountdown(
    contest.status === "register" ? contest.startAt :
    contest.status === "live" ? contest.endAt :
    contest.announceAt
  )
  //  "far" = รอบนี้ยังแข่งอยู่และยังไม่ใกล้วันจบ -> ช่องนั้นยังเป็นกล่องปิดรับตามเดิม
  const r2 = useRound2Phase(contest.endAt)
  const prizes = [...(contest.prizes ?? [])].sort((a, b) => (a.place ?? 9) - (b.place ?? 9))
  const pool = prizes.reduce((sum, p) => sum + (p.amount ?? 0), 0)
  const day = (iso?: string) => shortDay(iso, lang)
  const dayTime = (iso?: string) => shortDayTime(iso, lang)

  const schedule = [
    { when: dayTime(contest.registerOpenAt), title: t.phRegister, note: t.phRegisterNote, on: contest.status === "register" },
    { when: dayTime(contest.startAt), title: t.phStart, note: t.phStartNote, on: contest.status === "live" },
    { when: dayTime(contest.endAt), title: t.phEnd, note: t.phEndNote, on: contest.status === "judging" },
    { when: dayTime(contest.announceAt), title: t.phAnnounce, note: t.phAnnounceNote, on: contest.status === "done" },
  ]

  return (
    <div className="mx-auto max-w-[1100px]">
      <section className="relative overflow-hidden border-b border-bk-line">
        <CandleBand className="pointer-events-none absolute inset-x-0 bottom-0 h-[150px] text-bk-line opacity-30" />
        <div className="relative grid gap-6 px-4 py-7 sm:px-8 md:grid-cols-[1.08fr_0.92fr] md:items-center md:gap-10 md:py-11">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ok">
                <span className="h-[7px] w-[7px] rounded-full bg-ok shadow-[0_0_0_3px_rgba(46,203,148,0.16)]" />
                {contest.title}
              </span>
              <div className="flex shrink-0 gap-0.5 rounded-bk border border-bk-line bg-bk-sunken p-0.5">
                {LANGS.map(l => (
                  <button key={l} onClick={() => { setLang(l); try { localStorage.setItem("semi.lang", l) } catch {} }}
                    className={`rounded-bk px-2 py-1 text-[11px] font-bold ${lang === l ? "bg-accent text-white" : "text-bk-muted"}`}>
                    {LANG_LABEL[l]}
                  </button>
                ))}
              </div>
            </div>

            <h1 className="mt-3 text-[27px] font-bold leading-[1.3] tracking-[-0.01em] md:text-[40px] md:leading-[1.22]">
              {t.heroA} <span className="text-gold">{t.heroGold}</span>
              <br />
              {t.heroB}
            </h1>
            <p className="mt-2.5 max-w-[46ch] text-[14px] leading-[1.7] text-bk-muted">
              {t.heroLede.replace("{bal}", money(contest.startBalance, contest.currency))}
            </p>

            <div className="mt-4 flex flex-wrap gap-x-5">
              <span className="flex items-center gap-2 py-1.5 text-[12.5px] text-bk-muted">
                <Chart /> {contest.broker} {contest.accountType} ·{" "}
                <b className="font-mono font-medium text-bk-ink">{contest.symbol}</b>
              </span>
              <span className="flex items-center gap-2 py-1.5 text-[12.5px] text-bk-muted">
                <Clock /> {t.startsOn} <b className="font-mono font-medium text-bk-ink">{day(contest.startAt)}</b>
              </span>
              <span className="flex items-center gap-2 py-1.5 text-[12.5px] text-bk-muted">
                <Users /> {t.takes} <b className="font-mono font-medium text-bk-ink">{seats || "—"}</b>
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {canRegister ? (
                <>
                  <Link href="/contest/register"
                    className="inline-flex items-center gap-2 rounded-bk bg-accent px-5 py-3.5 text-[14.5px] font-semibold text-white shadow-[0_6px_20px_rgba(77,124,254,0.28)]">
                    {myCode ? t.myEntry : t.register} <Arrow />
                  </Link>
                  {seatsLeft !== null && (
                    <span className="text-[12.5px] text-bk-muted">
                      {t.seatsLeft} {seatsLeft} / {seats}
                      <span className="mt-1.5 block h-1 w-[116px] overflow-hidden rounded-sm bg-bk-line">
                        <span className="block h-full bg-accent" style={{ width: `${(seatsLeft / seats) * 100}%` }} />
                      </span>
                    </span>
                  )}
                </>
              ) : r2 && r2 !== "far" ? (
                /* Near the end of a round the box stops saying "no" and
                   starts saying "not yet, here is when". Same slot: it is
                   where a visitor looks to find out if they can get in. */
                <Round2Strip lang={lang} endAt={contest.endAt} />
              ) : (
                /* A full round is the first thing a visitor needs to know;
                   grey small print was being read as "register here". */
                <div className={`inline-flex items-center gap-3 rounded-bk border px-4 py-3 ${
                  full && contest.status === "register"
                    ? "border-warn-line bg-warn-soft"
                    : "border-bk-line bg-bk-sunken"
                }`}>
                  <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[17px] font-extrabold ${
                    full && contest.status === "register"
                      ? "bg-warn text-white"
                      : "bg-bk-line text-bk-muted"
                  }`}>
                    {full && contest.status === "register" ? String(seats) : "—"}
                  </span>
                  <span>
                    <span className={`block text-[15px] font-extrabold leading-tight ${
                      full && contest.status === "register" ? "text-warn" : "text-bk-muted"
                    }`}>
                      {full && contest.status === "register" ? t.seatsFull : t.registerClosed}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-bk-muted">
                      {contest.status === "done" ? t.nextRound : t.watchOnly}
                    </span>
                  </span>
                </div>
              )}
            </div>

            {myCode && (
              <p className="mt-3 inline-block rounded-bk bg-ok-soft px-3 py-2 text-[12px] font-semibold text-ok-ink">
                {t.yourCode}: <span className="font-mono">{myCode}</span>
              </p>
            )}
          </div>

          <div className="overflow-hidden rounded-[16px] border border-bk-line bg-gradient-to-b from-[#11131a] to-bk-surface">
            <div className="flex items-center justify-between border-b border-bk-line px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-bk-muted">
              <span>{t.prizePool}</span>
              <span>{contest.broker}</span>
            </div>
            <div className="px-4 pb-1.5 pt-[18px] text-center">
              <b className="block font-mono text-[46px] font-bold leading-none tracking-[-0.02em] text-gold md:text-[56px]">
                ${pool}
              </b>
              <span className="mt-2 block text-[12.5px] text-bk-muted">{t.poolNote}</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-px border-t border-bk-line bg-bk-line">
              {prizes.slice(0, 3).map((p, i) => (
                <div key={i} className="bg-bk-surface px-1.5 py-3 text-center">
                  <span className={`flex items-center justify-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] ${i === 0 ? "text-gold" : "text-bk-muted"}`}>
                    <Medal /> {p.place === 1 ? "1st" : p.place === 2 ? "2nd" : "3rd"}
                  </span>
                  <b className={`mt-1.5 block font-mono text-[20px] font-bold ${i === 0 ? "text-gold-ink" : ""}`}>
                    {typeof p.amount === "number" ? `$${p.amount}` : loc(p.label, lang)}
                  </b>
                </div>
              ))}
            </div>
            {cd && (
              <div className="grid grid-cols-4 border-t border-bk-line">
                {([[cd.d, t.days], [cd.h, t.hours], [cd.m, t.minutes], [cd.s, t.seconds]] as const).map(([v, unit], i) => (
                  <div key={unit} className={`px-1 py-3 text-center ${i ? "border-l border-bk-line" : ""}`}>
                    <b className="block font-mono text-[21px] font-medium tabular-nums">{pad(v as number)}</b>
                    <span className="text-[10px] tracking-[0.04em] text-bk-muted">{unit}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="px-4 sm:px-8">
        {!!contest.perks?.length && (
          <section className="py-6">
            <div className="flex items-center gap-3 rounded-bk border border-gold-line bg-gold-soft px-4 py-3.5 text-[13px] text-gold-ink">
              <span className="text-[19px] text-gold"><Gift /></span>
              <span>
                {loc(contest.perks[0].text, lang)}
                {contest.status === "register" && perks > 0 && (
                  <> · <b className="text-white">{t.spotsLeft} {perksLeft}</b></>
                )}
              </span>
            </div>
          </section>
        )}

        <section className="border-t border-bk-line py-6">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 className="text-[16px] font-bold tracking-[-0.01em]">{t.requirements}</h2>
            <span className="text-[11.5px] text-bk-muted">{t.sameForAll}</span>
          </div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-bk border border-bk-line bg-bk-line md:grid-cols-4">
            {([
              [t.broker, contest.broker ?? "—", false],
              ["Account", `${contest.accountType ?? "—"} · ${t.demo}`, false],
              [t.startingBalance, money(contest.startBalance, contest.currency), true],
              ["Symbol", contest.symbol ?? "—", true],
            ] as Array<[string, string, boolean]>).map(([k, v, mono]) => (
              <div key={k} className="bg-bk-surface px-3.5 py-3">
                <dt className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-bk-muted">{k}</dt>
                <dd className={`m-0 text-[14px] font-semibold ${mono ? "font-mono" : ""}`}>{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-t border-bk-line py-6">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 className="text-[16px] font-bold tracking-[-0.01em]">{t.schedule}</h2>
            <span className="text-[11.5px] text-bk-muted">{t.serverTime}</span>
          </div>
          <div className="grid md:grid-cols-4">
            {schedule.map((s, i) => (
              <div
                key={s.title}
                className={`relative border-l py-3.5 pl-6 md:border-l-0 md:border-t md:py-0 md:pl-0 md:pr-4 md:pt-6 ${
                  i === 0 ? "border-l-transparent" : s.on ? "border-l-ok" : "border-l-bk-line"
                } ${s.on ? "md:border-t-ok" : "md:border-t-bk-line"}`}
              >
                {/* The live phase breathes. It is the only thing on the page
                    that says "you are here" without words, and the schedule
                    is read at a glance more often than it is read at all. */}
                <span
                  className={`absolute left-[-5px] top-[17px] h-[9px] w-[9px] rounded-full md:left-0 md:top-[-5px] ${
                    s.on ? "ct-phase bg-ok text-ok" : "bg-bk-line"
                  }`}
                />
                <span className={`font-mono text-[11.5px] font-medium ${s.on ? "text-ok" : "text-bk-muted"}`}>{s.when}</span>
                <strong className="mb-0.5 mt-1 block text-[13.5px] font-semibold">{s.title}</strong>
                <small className="block text-[12px] leading-[1.5] text-bk-muted">{s.note}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-bk-line py-6">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 className="text-[16px] font-bold tracking-[-0.01em]">{t.leaderboard}</h2>
            <span className="text-[11.5px] text-bk-muted">{entries} {t.trader}</span>
          </div>
          <Board rows={board} t={t} slug={contest.slug} currency={contest.currency}
                 limits={{ ddLimitPct: contest.ddLimitPct, minTradeDays: contest.minTradeDays,
                           minTrades: contest.minTrades }} />
          <p className="mt-3 flex items-center gap-2 text-[11.5px] text-bk-muted">
            <Info /> {t.unverified}
          </p>
        </section>

        {!!contest.sponsors?.length && (
          <section className="border-t border-bk-line py-6">
            <Sponsors sponsors={contest.sponsors} lang={lang} title={t.sponsors} />
          </section>
        )}

        {contest.status === "done" && !!contest.winners?.length && (
          <section className="border-t border-bk-line py-6">
            <h2 className="mb-3 text-[16px] font-bold">{t.winners}</h2>
            <ul className="flex flex-col gap-2">
              {contest.winners.map((w, i) => (
                <li key={i} className="flex items-baseline gap-2.5 text-[13px]">
                  <span className={w.place === 1 ? "text-gold" : "text-bk-muted"}><Medal /></span>
                  <span className="font-bold">{w.entry?.displayName ?? "—"}</span>
                  <span className="font-mono text-[12px] text-ok">{round0(w.verifiedProfit)}</span>
                  <span className="text-[11px] text-bk-muted">{t.verified}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {children}

        <section className="flex flex-wrap items-center gap-2 border-t border-bk-line py-5">
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-bk-muted">{t.archive}</span>
          {archive.filter(a => a.slug !== contest.slug).map(a => (
            <Link key={a.slug} href={`/contest/${a.slug}`}
              className="rounded-bk border border-bk-line bg-bk-sunken px-2.5 py-1 text-[11.5px] hover:border-accent">
              {a.title}
            </Link>
          ))}
          <Link href="/contest/history"
            className="rounded-bk border border-bk-line px-2.5 py-1 text-[11.5px] font-semibold text-accent hover:border-accent">
            {t.allRounds} →
          </Link>
        </section>
      </div>
    </div>
  )
}
