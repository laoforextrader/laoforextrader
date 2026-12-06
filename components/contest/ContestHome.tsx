"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { DICT, LANGS, LANG_LABEL, loc, pickLang, shortDay, shortDayTime, type Lang } from "@/lib/contest/i18n"
import Round2Strip, { useRound2Phase } from "@/components/contest/Round2Strip"
import type { BoardRow, Contest } from "@/lib/contest/store"
import { Medal, Clock, Users, Chart, Gift, Info, Arrow, CandleBand } from "@/components/contest/icons"
import Sponsors from "@/components/contest/Sponsors"
import Board from "@/components/contest/Board"
import Podium, { type PodiumWinner } from "@/components/contest/Podium"
import { money, pad } from "@/components/contest/money"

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

export default function ContestHome({
  contest, rows, entries, archive, myCode, winners, children,
}: {
  contest: Contest
  rows: BoardRow[]
  entries: number
  archive: Array<{ slug: string; title: string; status: string }>
  myCode: string | null
  //  Set once the owner publishes the result. The page does not become a
  //  different page then — it is the same round, with the race replaced by
  //  its outcome, so the prizes, the schedule and the sponsors all stay
  //  where readers already know to look for them.
  winners?: PodiumWinner[]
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

  //  The round is showing its result, not its race. Driven by the winners
  //  the page was handed, so a round whose dates have passed but whose
  //  result the owner has not published yet still reads as a live board.
  const done = !!winners?.length
  //  A clock counts down to the thing people are waiting for, and once the
  //  result is up there is nothing left to wait for — the announcement has
  //  already happened on this page. Counting to `announceAt` after that just
  //  ticks beside a result everyone can already read.
  const cd = useCountdown(
    done ? undefined :
    contest.status === "register" ? contest.startAt :
    contest.status === "live" ? contest.endAt :
    contest.announceAt
  )
  //  "far" = รอบนี้ยังแข่งอยู่และยังไม่ใกล้วันจบ -> ช่องนั้นยังเป็นกล่องปิดรับตามเดิม
  const r2 = useRound2Phase(contest.endAt)
  const prizes = [...(contest.prizes ?? [])].sort((a, b) => (a.place ?? 9) - (b.place ?? 9))
  //  What the round actually was. "In profit" is the honest headline for a
  //  martingale contest: in round 1 it was 2 of 20.
  const inProfit = board.filter(r => r.ok !== false && (r.profit ?? 0) > 0).length
  const wiped = board.filter(r => r.status === "blown" || (r.why ?? []).includes("blown")).length
  const pool = prizes.reduce((sum, p) => sum + (p.amount ?? 0), 0)
  const day = (iso?: string) => shortDay(iso, lang)
  const dayTime = (iso?: string) => shortDayTime(iso, lang)

  const schedule = [
    { when: dayTime(contest.registerOpenAt), title: t.phRegister, note: t.phRegisterNote, on: contest.status === "register" },
    { when: dayTime(contest.startAt), title: t.phStart, note: t.phStartNote, on: contest.status === "live" },
    { when: dayTime(contest.endAt), title: t.phEnd, note: t.phEndNote, on: contest.status === "judging" },
    { when: dayTime(contest.announceAt), title: t.phAnnounce, note: t.phAnnounceNote, on: contest.status === "done" },
  ]

  //  The prize card. While a round is on it belongs beside the headline —
  //  the money is why people enter. Once the result is up, nobody is
  //  deciding whether to enter this round any more, so it moves down to sit
  //  with what is still useful: the perk, the sponsors, the next round.
  const prizeCard = (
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
  )

  return (
    <div className="mx-auto max-w-[1100px]">
      <section className="relative overflow-hidden border-b border-bk-line">
        <CandleBand className="pointer-events-none absolute inset-x-0 bottom-0 h-[150px] text-bk-line opacity-30" />
        <div className={`relative grid gap-6 px-4 py-7 sm:px-8 md:items-center md:gap-10 md:py-11 ${done ? "" : "md:grid-cols-[1.08fr_0.92fr]"}`}>
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] ${
                done ? "text-bk-muted" : "text-ok"
              }`}>
                <span className={`h-[7px] w-[7px] rounded-full ${
                  done ? "bg-bk-line" : "bg-ok shadow-[0_0_0_3px_rgba(46,203,148,0.16)]"
                }`} />
                {contest.title}{done ? ` · ${t.roundClosed}` : ""}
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

          {!done && prizeCard}
        </div>
      </section>

      <div className="px-4 sm:px-8">
        {!!contest.perks?.length && !done && (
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

        {/* What to set up before entering — for a round still taking entries. */}
        {!done && (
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
        )}

        {/* Dates to come, for a round that still has some. */}
        {!done && (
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
        )}

        {done && (
          <section className="border-t border-bk-line py-6">
            <div className="mb-3.5 flex items-baseline justify-between gap-3">
              <h2 className="text-[16px] font-bold tracking-[-0.01em]">{t.finalTitle}</h2>
              <span className="text-[11.5px] text-bk-muted">{shortDay(contest.endAt, lang)}</span>
            </div>
            <Podium winners={winners ?? []} prizes={prizes} t={t} currency={contest.currency} />
            <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-bk border border-bk-line bg-bk-line">
              {([
                [String(entries), t.entered, ""],
                [String(inProfit), t.inProfit, "text-ok"],
                [String(wiped), t.wipedOut, "text-bad"],
              ] as Array<[string, string, string]>).map(([v, k, tone]) => (
                <div key={k} className="bg-bk-surface px-3 py-3 text-center">
                  <b className={`block font-mono text-[22px] font-bold leading-none tabular-nums ${tone}`}>{v}</b>
                  <span className="mt-1.5 block text-[10.5px] uppercase tracking-[0.06em] text-bk-muted">{k}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="border-t border-bk-line py-6">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 className="text-[16px] font-bold tracking-[-0.01em]">
              {done ? t.finalStandings : t.leaderboard}
            </h2>
            <span className="text-[11.5px] text-bk-muted">{entries} {t.trader}</span>
          </div>
          <Board rows={board} t={t} slug={contest.slug} currency={contest.currency}
                 showPodium={!done}
                 limits={{ ddLimitPct: contest.ddLimitPct, minTradeDays: contest.minTradeDays,
                           minTrades: contest.minTrades }} />
          {!done && (
            <p className="mt-3 flex items-center gap-2 text-[11.5px] text-bk-muted">
              <Info /> {t.unverified}
            </p>
          )}
        </section>

        {done && (
          <section className="border-t border-bk-line py-6">
            {/* The card carries its own heading; a section title above it
                said the same words twice. */}
            <div className="max-w-[420px]">{prizeCard}</div>
            {!!contest.perks?.length && (
              <div className="mt-3 flex items-center gap-3 rounded-bk border border-gold-line bg-gold-soft px-4 py-3.5 text-[13px] text-gold-ink">
                <span className="text-[19px] text-gold"><Gift /></span>
                <span>{loc(contest.perks[0].text, lang)}</span>
              </div>
            )}
          </section>
        )}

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
