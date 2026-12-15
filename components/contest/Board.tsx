"use client"

import Link from "next/link"
import type { BoardRow, ContestLimits } from "@/lib/contest/store"
import { Trophy, Medal } from "@/components/contest/icons"
import { ContestAvatar, resolveAvatar, isPhoto, type AvatarDef } from "@/components/contest/avatars"

/** One contestant's mark: their own photo when they have one, else ours. */
function Mark({ row, def, size }: { row: BoardRow; def?: AvatarDef; size: number }) {
  if (isPhoto(row.avatar)) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={row.avatar} alt="" width={size} height={size}
           referrerPolicy="no-referrer"
           className="shrink-0 rounded-[12px] object-cover"
           style={{ width: size, height: size }} />
    )
  }
  return def ? <ContestAvatar def={def} size={size} className="shrink-0" /> : null
}
import Flag from "@/components/contest/Flag"
import { cur0, curSigned0, signed0, usd0 } from "@/components/contest/money"

// The leaderboard table, and the small podium that sits on top of it while a
// round is running. Lifted out of ContestHome so the results page shows the
// same table under its own, much bigger podium — one table, one set of rules
// about what a row means.

/**
 * One animal mark per contestant, and never the same one twice.
 *
 * A mark somebody picked is theirs. The rest are derived from the MT5 login,
 * which is stable, and nudged along when two of them land on the same animal
 * — two identical foxes on one board would be worse than the plain text this
 * replaced.
 */
export function avatarMap(rows: BoardRow[]): Map<string, AvatarDef> {
  const taken = new Set<string>()
  const out = new Map<string, AvatarDef>()
  // Chosen marks are claimed first, so a derived one never takes a seat that
  // a contestant asked for.
  for (const r of rows) {
    if (isPhoto(r.avatar)) continue   // their own photo claims no animal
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

/**
 * Rank 1-3 carry a cup; everyone else carries their number.
 *
 * Place 0 means "not placed" — out on a criterion, or simply not in profit —
 * and gets a dash. A zero in that column read as a rank, which is how the
 * table came to show a wiped-out account sitting at "0" in the standings.
 */
export function RankMark({ place }: { place: number }) {
  if (place === 1) return <span className="inline-flex text-[15px] text-gold"><Trophy /></span>
  if (place === 2) return <span className="inline-flex text-[15px] text-bk-muted"><Medal /></span>
  if (place === 3) return <span className="inline-flex text-[15px] text-[#c08a52]"><Medal /></span>
  if (place <= 0) return <span className="text-[12px] text-bk-line">—</span>
  return <span className="font-mono text-[12px] font-semibold tabular-nums text-bk-muted">{place}</span>
}

function Podium({ rows: all, marks, currency }: { rows: BoardRow[]; marks: Map<string, AvatarDef>; currency?: string }) {
  //  Only entries in the running stand on the podium, and only in profit.
  //  Without the first an entry that broke the drawdown limit could take
  //  third place on the strength of a number the rules already disqualified;
  //  without the second, a day when three people are down would crown the
  //  smallest loss. The table below still numbers everyone in the running.
  const rows = all.filter(r => r.ok !== false && (r.profit ?? 0) > 0)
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
        <Mark row={r} def={marks.get(r._id)} size={place === 1 ? 26 : 22} />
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
 *
 * `showPodium` is off on the results page, which has a podium of its own.
 */
export default function Board({ rows, t, slug, currency, limits, showPodium = true }:
  { rows: BoardRow[]; t: any; slug: string; currency?: string; limits?: ContestLimits; showPodium?: boolean }) {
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
  //  Everyone still in the running is numbered, in profit or not: this is a
  //  standings table and a contestant who is down $18 is twelfth, not
  //  nowhere. What does not get a number is a row that is out — a blown
  //  account, a drawdown past the limit, an EA nobody has heard from — so
  //  the numbers always read as "places being contested" and the podium
  //  above can never be contradicted by the table under it.
  let rank = 0
  const places = rows.map(r => r.ok !== false ? ++rank : 0)
  return (
    <>
      {showPodium && <Podium rows={rows} marks={marks} currency={currency} />}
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
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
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
            const place = places[i]
            const tone = (r.profit ?? 0) >= 0 ? "text-ok" : "text-bad"
            const def = marks.get(r._id)
            // The floating part of the account, which is what separates a
            // contestant who has banked a lead from one who is holding it.
            const float = typeof r.equity === "number" && typeof r.balance === "number"
              ? r.equity - r.balance : null
            const ddOver = (r.why ?? []).includes("dd")
            //  A blown account says one word, the same word for everyone.
            //  How we came to know it — a hand check, or the EA reporting a
            //  zero — is not the reader's business and made the row noisy:
            //  the two accounts the owner checked carried three lines each
            //  while the ones that blew up in public carried one.
            const blown = r.status === "blown" || (r.why ?? []).includes("blown")
            //  Past the round's silence limit: the row has already said so
            //  above, so the quiet reminder below must not repeat it.
            const stale = (r.why ?? []).includes("stale")
            return (
              <tr key={r._id} className={`border-t border-bk-line ${
                place <= 3 && place > 0 ? "bg-bk-sunken/40" : ""
              } ${
                //  Past the round's silence limit the whole row goes grey —
                //  name, mark, flag, every figure. Nobody has confirmed any
                //  of it today, so none of it should read as current. It is
                //  a quieter thing to say than a red verdict beside the
                //  number, and it says the same: do not trust this line yet.
                stale ? "opacity-55 grayscale" : ""
              }`}>
                <td className="py-2 pr-2 text-center"><RankMark place={place} /></td>
                <td className="py-2 pr-2">
                  <span className="flex items-center gap-2">
                    <Mark row={r} def={def} size={24} />
                    <span className="min-w-0">
                      <Link href={`/contest/${slug}/${r.mtLogin}`} className="flex items-center gap-1.5 font-semibold hover:text-accent">
                        <Flag value={r.country} size={13} fallback="LA" />
                        <span className="truncate">{r.displayName}</span>
                      </Link>
                      {/* Everything else about the row on one line. It used
                          to be four stacked notes, which on a phone made a
                          single contestant taller than the three below. */}
                      <span className="flex flex-wrap items-center gap-x-1.5 font-mono text-[10.5px] leading-[1.6] text-bk-muted">
                        <span>#{r.mtLogin}</span>
                        {blown && (
                          <>
                            <span aria-hidden="true">·</span>
                            {/* The owner's own note sits in the title, where
                                it is there for them without being on the
                                page for everyone. */}
                            <span className="font-sans font-bold text-bad" title={r.auditNote || undefined}>
                              {t.blown}
                            </span>
                          </>
                        )}
                        {stale && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">{t.noUpdate} {r.staleFor} {t.hoursShort}</span>
                          </>
                        )}
                        {r.status === "flagged" && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans font-bold text-warn">{t.flagged}</span>
                          </>
                        )}
                        {r.status === "approved" && !r.lastSeen && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">{t.waitingEa}</span>
                          </>
                        )}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="py-2 pr-2 text-right font-mono font-semibold tabular-nums">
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
                <td className={`py-2 text-right font-mono font-semibold tabular-nums ${blown && (r.profit ?? 0) > 0 ? "text-bk-muted line-through" : tone}`}>
                  {curSigned0(r.profit, currency)}
                  {/* The dollar value of the same number, for a cent account. */}
                  {!(blown && (r.profit ?? 0) > 0) && usd0(r.profit, currency) && (
                    <span className="block text-[10px] font-normal text-bk-muted">{usd0(r.profit, currency)}</span>
                  )}
                  {/* Drawdown rides under the profit on a phone, where its
                      own column is hidden. It is half of what the round is
                      judged on; a board that shows only the winning half is
                      the wrong board to read on the device most people use. */}
                  <span className={`block text-[10px] font-normal sm:hidden ${ddOver ? "font-semibold text-bad" : "text-bk-muted"}`}>
                    DD {typeof r.maxDDPct === "number" ? `${r.maxDDPct.toFixed(1)}%` : "—"}
                  </span>
                </td>
                <td className={`hidden py-2.5 pl-2 text-right font-mono tabular-nums sm:table-cell ${tone}`}>
                  {typeof r.profitPct === "number" ? r.profitPct.toFixed(1) : "—"}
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
                    {typeof r.maxDDPct === "number" ? `${r.maxDDPct.toFixed(1)}%` : "—"}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      </div>
    </>
  )
}
