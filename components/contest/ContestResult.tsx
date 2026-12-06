"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { DICT, LANGS, LANG_LABEL, loc, pickLang, shortDay, type Lang } from "@/lib/contest/i18n"
import type { BoardRow, Contest } from "@/lib/contest/store"
import { Info } from "@/components/contest/icons"
import Sponsors from "@/components/contest/Sponsors"
import Board from "@/components/contest/Board"
import Podium, { type PodiumWinner } from "@/components/contest/Podium"

// The page a finished round turns into.
//
// It replaces the live page only when the owner ticks `resultsPublished`,
// never on the clock. Round 1 is the reason: two accounts were still
// reporting a profit on the board days after they had actually been wiped
// out, because their EA had stopped sending and the last number it sent
// stayed frozen. A page that published itself the moment the end date passed
// would have crowned the wrong people.
//
// Three places, and a place can be empty. In round 1 nobody else finished in
// profit, so third is an empty plinth with the reason written on it — which
// is a truer picture of what a martingale does over ten days than quietly
// promoting the least bad loss into the bronze.

export default function ContestResult({
  contest, rows, entries, archive, winners, children,
}: {
  contest: Contest
  rows: BoardRow[]
  entries: number
  archive: Array<{ slug: string; title: string; status: string }>
  winners: PodiumWinner[]
  children?: React.ReactNode
}) {
  // Same reason as the live page: localStorage does not exist on the server,
  // so reading it during the first render makes every string differ for
  // anyone who had picked EN or ไทย, and React throws the whole tree away.
  const [lang, setLang] = useState<Lang>("lo")
  useEffect(() => {
    try { setLang(pickLang(localStorage.getItem("semi.lang"))) } catch {}
  }, [])
  const t = DICT[lang]

  const prizes = [...(contest.prizes ?? [])].sort((a, b) => (a.place ?? 9) - (b.place ?? 9))
  const note = loc(contest.finalNote, lang)

  //  Three counts that say what the round actually was. "In profit" is the
  //  honest headline for a martingale contest: in round 1 it was 2 of 25.
  const inProfit = rows.filter(r => r.ok !== false && (r.profit ?? 0) > 0).length
  const blown = rows.filter(r => r.status === "blown" || (r.why ?? []).includes("blown")).length

  return (
    <div className="mx-auto max-w-[1100px]">
      <section className="border-b border-bk-line px-4 py-7 sm:px-8 md:py-10">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-bk-muted">
              <span className="h-[7px] w-[7px] rounded-full bg-bk-line" />
              {contest.title} · {t.roundClosed}
            </span>
            <h1 className="mt-2 text-[26px] font-bold leading-[1.25] tracking-[-0.01em] md:text-[36px]">
              {t.finalTitle} <span className="text-gold">{shortDay(contest.endAt, lang)}</span>
            </h1>
          </div>
          <div className="flex shrink-0 gap-0.5 rounded-bk border border-bk-line bg-bk-sunken p-0.5">
            {LANGS.map(l => (
              <button key={l} onClick={() => { setLang(l); try { localStorage.setItem("semi.lang", l) } catch {} }}
                className={`rounded-bk px-2 py-1 text-[11px] font-bold ${lang === l ? "bg-accent text-white" : "text-bk-muted"}`}>
                {LANG_LABEL[l]}
              </button>
            ))}
          </div>
        </div>

        <Podium winners={winners} prizes={prizes} t={t} currency={contest.currency} />

        {note && (
          <p className="mt-4 rounded-bk border border-bk-line bg-bk-sunken px-4 py-3 text-[13px] leading-[1.65] text-bk-ink">
            {note}
          </p>
        )}

        <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-bk border border-bk-line bg-bk-line">
          {([
            [String(entries), t.entered, ""],
            [String(inProfit), t.inProfit, "text-ok"],
            [String(blown), t.wipedOut, "text-bad"],
          ] as Array<[string, string, string]>).map(([v, k, tone]) => (
            <div key={k} className="bg-bk-surface px-3 py-3 text-center">
              <b className={`block font-mono text-[22px] font-bold leading-none tabular-nums ${tone}`}>{v}</b>
              <span className="mt-1.5 block text-[10.5px] uppercase tracking-[0.06em] text-bk-muted">{k}</span>
            </div>
          ))}
        </div>

        <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-[1.6] text-bk-muted">
          <span className="mt-[2px] shrink-0"><Info /></span>
          {t.finalLede}
        </p>
      </section>

      <div className="px-4 sm:px-8">
        <section className="border-t-0 py-6">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 className="text-[16px] font-bold tracking-[-0.01em]">{t.finalStandings}</h2>
            <span className="text-[11.5px] text-bk-muted">{entries} {t.trader}</span>
          </div>
          {/* No second podium here: the page already has one, four times the
              size, forty pixels up. */}
          <Board rows={rows} t={t} slug={contest.slug} currency={contest.currency}
                 showPodium={false}
                 limits={{ ddLimitPct: contest.ddLimitPct, minTradeDays: contest.minTradeDays,
                           minTrades: contest.minTrades }} />
          <p className="mt-3 text-[11.5px] text-bk-muted">{t.thanksAll}</p>
        </section>

        {!!contest.sponsors?.length && (
          <section className="border-t border-bk-line py-6">
            <Sponsors sponsors={contest.sponsors} lang={lang} title={t.sponsors} />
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
