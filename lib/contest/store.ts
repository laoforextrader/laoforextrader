import { createHash, randomInt } from "crypto"
import { sanityWrite } from "@/lib/sanityWrite"
import { memo, forget } from "@/lib/memo"
import { blindIndex, encryptPII, decryptPII } from "@/lib/pii"

// ─────────────────────────────────────────────────────────────────────────────
// Data layer for the demo trading contest.
//
// Two documents: `contest` (the round) and `contestEntry` (one contestant).
// The round carries every date, prize and rule, so opening the next round on
// another broker is a new document in the Studio and nothing else.
//
// Unlike the Semi dashboard there is no in-process cache here. The contest EA
// pushes once a minute, not every three seconds, and the leaderboard is read
// far more often than it is written — caching belongs in the route's own
// revalidate window, not in a lambda-local map that each instance sees
// differently.
// ─────────────────────────────────────────────────────────────────────────────

export type LocaleText = { en?: string; th?: string; lo?: string }

export interface ContestPrize { place?: number; amount?: number; label?: LocaleText }
export interface ContestRule { text?: LocaleText }
export interface ContestSponsor { name?: string; logo?: any; url?: string; role?: LocaleText }
export type { LocaleText as ContestLocaleText }

export interface Contest {
  _id: string
  title: string
  slug: string
  status: "upcoming" | "register" | "live" | "judging" | "done"
  broker?: string
  accountType?: string
  startBalance?: number
  currency?: string
  symbol?: string
  brokerSignupUrl?: string
  registerOpenAt?: string
  startAt: string
  //  When the market itself opened, where that is earlier than the start we
  //  published. Only the early-trade check reads it; everything else — the
  //  countdown, the EA's lock, the deposit cut-off, the silence clock —
  //  belongs to `startAt`, which is the time the contestants were told.
  tradeFromAt?: string
  endAt: string
  announceAt?: string
  //  A door held open after the round has already started, for the handful
  //  of people who missed the gun. See `registrationOpen`.
  lateRegisterUntil?: string
  //  ເກນຕັດສິນຂອງຮອບ — see ContestLimits
  ddLimitPct?: number
  minTradeDays?: number
  minTrades?: number
  staleHours?: number
  prizes?: ContestPrize[]
  //  One line under the prize table for anything that is not a cash place —
  //  consolation prizes, souvenirs from the broker.
  prizeNote?: LocaleText
  //  The small line under the prize pool figure. Left empty the page uses
  //  its own wording; a round whose broker pays differently sets its own,
  //  so a finished round keeps the terms it actually ran under.
  poolNote?: LocaleText
  perks?: ContestRule[]
  earlyBirdCount?: number
  rules?: ContestRule[]
  //  The broker's own conditions for paying out, kept apart from the
  //  contest rules: a reader must be able to tell whose condition it is.
  prizeTerms?: ContestRule[]
  sponsors?: ContestSponsor[]
  recap?: LocaleText
  maxEntries?: number
  winners?: Array<{ place?: number; verifiedProfit?: number; note?: string; entry?: any }>
  //  The owner's own switch. A round whose dates have passed is still shown
  //  as it was until this is ticked, because the board at the final whistle
  //  is not the result: two accounts in round 1 were still reporting a
  //  profit days after they had actually been wiped out, and only a human
  //  logging in with the investor password could tell. Nothing publishes a
  //  result here except a person who has checked it.
  resultsPublished?: boolean
  //  One line under the podium, in the owner's words.
  finalNote?: LocaleText
}

/** A leaderboard row. Deliberately free of email, contact and entry code. */
export interface BoardRow {
  _id: string
  entryNo?: number
  displayName: string
  mtLogin: string
  country?: string
  avatar?: string
  equity?: number
  balance?: number
  profit?: number
  profitPct?: number
  maxDDPct?: number
  trades?: number
  openPositions?: number
  deposits?: number
  status?: string
  lastSeen?: string
  tradeDays?: number
  //  Hours since the EA last reported, worked out on the server and carried
  //  on the row. A browser computing it at render time would disagree with
  //  the HTML it was handed, and the whole page would lose hydration.
  staleFor?: number
  //  Set by the ranking below, not stored: does this entry meet the round's
  //  own criteria. `why` holds the criteria it misses, as field names the UI
  //  turns into its own wording.
  ok?: boolean
  why?: string[]
  //  Nothing has been heard from this entry: either past the round's silence
  //  limit, or never reported at all. Such a row carries no standing anybody
  //  can trust, so it sorts below everyone — below a blown account, which at
  //  least told us what happened to it.
  silent?: boolean
  //  Set by the owner after logging into the account. It outranks every
  //  number above it, which is the point: those numbers come from an EA
  //  that may have stopped reporting days ago.
  auditNote?: string
}

/** The round's own judging criteria. All optional — an empty one means none. */
export interface ContestLimits {
  ddLimitPct?: number
  minTradeDays?: number
  minTrades?: number
  //  How long a row may go unheard-of before it stops counting as a standing.
  //  Counted in hours the contestant could have been online — see silentHours.
  staleHours?: number
  //  The round's own window. The silence clock runs inside it and nowhere
  //  else, so a contestant is never marked for a laptop closed before the
  //  round began or after it finished.
  startAt?: string
  endAt?: string
}

const HOUR = 3_600_000
const DAY = 24 * HOUR
const WEEK = 7 * DAY
//  Gold stops on Friday evening and starts again on Sunday evening: 49 hours
//  when there is nothing to report and no reason for anyone's machine to be
//  on. Written in UTC because that is what the broker's week turns on.
const CLOSE_FROM_FRI_UTC = 21   // Friday 21:00 UTC
const CLOSED_MS = 2 * DAY + HOUR

/** The most recent Friday 21:00 UTC at or before `ms`. */
function weekendStart(ms: number): number {
  const d = new Date(ms)
  const fri = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), CLOSE_FROM_FRI_UTC)
  const back = (d.getUTCDay() - 5 + 7) % 7
  const at = fri - back * DAY
  return at > ms ? at - WEEK : at
}

/**
 * Hours of silence that actually count against a contestant.
 *
 * Not hours on a clock. A round runs for two weeks over two weekends, and a
 * contestant who shuts a laptop on Friday evening has done nothing wrong —
 * there is no market to report on. Neither has one who stops the day after
 * the round ends. So the clock runs only between the start and the end of
 * the round, and only while the market is open.
 *
 * It follows that coming back at any point sets it to zero, and that a round
 * which has finished cannot push anybody over the line afterwards: the window
 * stops growing at `endAt`.
 */
export function silentHours(
  lastSeen?: string, startAt?: string, endAt?: string, now: number = Date.now()
): number | undefined {
  const seen = lastSeen ? Date.parse(lastSeen) : NaN
  if (!Number.isFinite(seen)) return undefined
  const start = startAt ? Date.parse(startAt) : NaN
  const end = endAt ? Date.parse(endAt) : NaN
  //  Silence before the gun does not count, and neither does silence after
  //  the whistle. With no dates to go by, fall back to plain elapsed time.
  const from = Math.max(seen, Number.isFinite(start) ? start : seen)
  const to = Math.min(now, Number.isFinite(end) ? end : now)
  if (!(to > from)) return 0

  let closed = 0
  for (let w = weekendStart(from); w < to; w += WEEK) {
    const a = Math.max(from, w)
    const b = Math.min(to, w + CLOSED_MS)
    if (b > a) closed += b - a
  }
  return Math.max(0, Math.floor(((to - from) - closed) / HOUR))
}

const CONTEST_FIELDS = `
  _id, title, "slug": slug.current, status, broker, accountType, startBalance,
  currency, symbol, brokerSignupUrl, registerOpenAt, startAt, tradeFromAt, endAt, announceAt,
  lateRegisterUntil,
  prizes, prizeNote, poolNote, perks, earlyBirdCount, rules, prizeTerms, sponsors, recap, maxEntries,
  ddLimitPct, minTradeDays, minTrades, staleHours, resultsPublished, finalNote,
  winners[]{ place, verifiedProfit, note, entry->{ _id, displayName, mtLogin, country, avatar, profit, profitPct } }
`

/**
 * The round the site should be showing.
 *
 * A round that is still running or being judged always wins over a finished
 * one, even if a later round has already been created for registration — so
 * during the 2-3 judging days the homepage still shows the race people care
 * about, and round 2 is reachable by its own URL.
 */
/**
 * The round in play. Cached for a minute, because every EA heartbeat asks
 * for it and the answer changes a handful of times per round.
 *
 * Note what this costs uncached: while no round is `live` the first query
 * finds nothing and a second one runs, so this was TWO requests per beat.
 */
export async function currentContest(): Promise<Contest | null> {
  return memo("contest:current", 60_000, currentContestFresh)
}

/**
 * Which part of its life a round is in, worked out from its own dates.
 *
 * The status field in the Studio used to decide this, which meant a round
 * opened when somebody was at a keyboard to tick it. Registration for round
 * 2 opens at eight in the morning precisely so there is a person awake to
 * answer the people signing up — not so that person has to start the round
 * by hand before they can do that.
 *
 * `resultsPublished` is still the owner's own switch and still wins: the
 * board at the final whistle is not the result, and only a human who has
 * checked the accounts may say otherwise.
 */
/**
 * The moment this round's trading actually opens.
 *
 * Normally the start we published. A round announced for later than the
 * market's own open carries `tradeFromAt` as well — round 2 said 08:00
 * Vientiane and gold opens at 06:00 — and in that gap a contestant whose EA
 * fired at the open is not early; we were late. Both the early-trade check
 * and the lock the EA is handed read this, so the gate and the accusation
 * can never disagree.
 *
 * Two guards, because this is the one date that can let somebody trade
 * before everyone else: it is never later than the published start, and it
 * is ignored when it sits more than a day before it. No market opens that
 * far ahead of a start we chose, so a date typed wrong in Studio cannot open
 * a round a week early — it just falls back to the start.
 */
export function tradingOpensAt(c: { startAt?: string; tradeFromAt?: string }): number {
  const start = c.startAt ? Date.parse(c.startAt) : NaN
  const from = c.tradeFromAt ? Date.parse(c.tradeFromAt) : NaN
  if (!Number.isFinite(from)) return start
  if (!Number.isFinite(start)) return from
  if (from > start) return start
  if (start - from > DAY) return start
  return from
}

export function phaseOf(c: Contest, now: number = Date.now()): Contest["status"] {
  const ms = (s?: string) => (s ? Date.parse(s) : NaN)
  const open = ms(c.registerOpenAt), start = ms(c.startAt), end = ms(c.endAt)
  //  A round with no dates at all has nothing to go on, so whatever the
  //  Studio says stands — that is the only way to drive one by hand.
  if (!Number.isFinite(open) && !Number.isFinite(start)) return c.status
  if (c.resultsPublished) return "done"
  if (Number.isFinite(end) && now >= end) return "judging"
  if (Number.isFinite(start) && now >= start) return "live"
  if (Number.isFinite(open) && now >= open) return "register"
  return "upcoming"
}

/**
 * May somebody still sign up for this round?
 *
 * Normally this is nothing but the phase: a round takes entries while it is
 * in `register` and stops the moment it starts. Round 2 needed more than
 * that — two people missed the gun by a day and the owner wanted them in —
 * and there is no safe way to reopen the gate by moving a date. `startAt` is
 * what the EA locks on, so pushing it forward would lock every contestant
 * out in the middle of the round, and the EA closes what it finds outside
 * its window: it would have flattened their open trades.
 *
 * So this is a second switch that opens the sign-up form and nothing else.
 * The board stays up, the homepage still says the round is running, and no
 * EA ever sees it. The sign-up page is not linked from anywhere while a
 * round is live, so in practice only the people sent the link find it.
 *
 * It is a deadline rather than a flag on purpose. A flag stays on until
 * somebody remembers it; a time closes itself.
 */
export function registrationOpen(c: Contest, now: number = Date.now()): boolean {
  if (c.status === "register") return true
  const until = c.lateRegisterUntil ? Date.parse(c.lateRegisterUntil) : NaN
  if (!Number.isFinite(until) || now >= until) return false
  //  Never past the end of the round, whatever that date says.
  const end = c.endAt ? Date.parse(c.endAt) : NaN
  return !Number.isFinite(end) || now < end
}

/** A round as the site should see it: its phase written into `status`. */
function dated(c: Contest | null): Contest | null {
  return c ? { ...c, status: phaseOf(c) } : null
}

async function currentContestFresh(): Promise<Contest | null> {
  //  One query for every round, then the choice is made here, because the
  //  phase is a function of the clock and GROQ cannot be asked about now.
  //  There are two documents; there will not be two hundred.
  const all = (await sanityWrite.fetch<Contest[]>(
    `*[_type == "contest"] | order(startAt desc){${CONTEST_FIELDS}}`
  ) ?? []).map(c => ({ ...c, status: phaseOf(c) }))

  //  A round being fought, or judged, outranks one that has finished even
  //  when a later round is already taking entries — during the two or three
  //  judging days the page still shows the race people care about.
  const pick = (s: Contest["status"]) => all.filter(c => c.status === s)
  const byStart = (a: Contest, b: Contest) => Date.parse(a.startAt ?? "") - Date.parse(b.startAt ?? "")
  const live = [...pick("live"), ...pick("judging")].sort(byStart).reverse()[0]
  if (live) return live
  const open = pick("register").sort(byStart)[0]
  if (open) return open
  const done = pick("done").sort((a, b) => Date.parse(a.endAt ?? "") - Date.parse(b.endAt ?? ""))
  return done[done.length - 1] ?? null
}

export async function contestBySlug(slug: string): Promise<Contest | null> {
  return dated(await sanityWrite.fetch<Contest | null>(
    `*[_type == "contest" && slug.current == $slug][0]{${CONTEST_FIELDS}}`, { slug }
  ))
}

/** Every round that has actually run or opened, newest first. */
export async function allContests(): Promise<Contest[]> {
  //  The archive strip. It changes when a round ends, so minutes-old is fine.
  //
  //  A round whose registration has not opened yet is not in the archive:
  //  it is a round being written. Without this it appeared in the strip
  //  headed "past rounds" with a live link, so the next round leaked onto
  //  the results page the moment its document was created (seen 2026-12-06,
  //  round 2 showing up hours before registration opened).
  //
  //  Cached for a minute, not five: the strip is where a new round first
  //  appears, and nobody should have to wait five minutes past eight.
  return memo("contest:all", 60_000, async () =>
    ((await sanityWrite.fetch<Contest[]>(
      `*[_type == "contest"] | order(startAt desc){${CONTEST_FIELDS}}`
    )) ?? []).map(c => ({ ...c, status: phaseOf(c) })).filter(c => c.status !== "upcoming")
  )
}

/**
 * The leaderboard for a round, best profit first.
 *
 * Disqualified entries are dropped; everyone else is shown, including those
 * who blew the account. Hiding them would make the board a lie about what a
 * martingale does over ten days, and the owner's own rule is that the numbers
 * are reported as they are.
 */
export async function leaderboard(contestId: string): Promise<BoardRow[]> {
  //  Ten seconds. The EA behind each row writes far less often than that,
  //  so this cannot show a number older than the data already was.
  return memo(`contest:board:${contestId}`, 10_000, () => leaderboardFresh(contestId))
}

async function leaderboardFresh(contestId: string): Promise<BoardRow[]> {
  //  The round's criteria come with the rows, in one query. They live on the
  //  contest document so a round is judged the way it was announced: round 1
  //  had no drawdown limit and must not acquire one retroactively because
  //  round 2 has one.
  const res = await sanityWrite.fetch<{ lim: any; rows: BoardRow[] }>(
    `{
       "lim": *[_id == $id][0]{ ddLimitPct, minTradeDays, minTrades, staleHours,
                                startAt, endAt, resultsPublished, status },
       "rows": *[_type == "contestEntry" && contest._ref == $id &&
          status in ["approved", "active", "flagged", "blown"]]{
          _id, entryNo, displayName, mtLogin, country, avatar, equity, balance, profit, profitPct,
          maxDDPct, trades, tradeDays, openPositions, deposits, status, lastSeen, auditNote
        }
     }`,
    { id: contestId }
  )
  const raw = res?.lim ?? {}
  //  The silence clock only runs while the race does. Once the owner has
  //  published the result every EA goes quiet, and a clock still running
  //  would turn every row stale at once — wiping out the ranks on the very
  //  page that announces the winners.
  const over = raw.resultsPublished === true || raw.status === "done"
  const lim: ContestLimits = {
    ddLimitPct: raw.ddLimitPct,
    minTradeDays: raw.minTradeDays,
    minTrades: raw.minTrades,
    staleHours: over ? 0 : raw.staleHours,
    startAt: raw.startAt,
    endAt: raw.endAt,
  }
  return rankBoard(res?.rows ?? [], lim)
}

/**
 * Rank the board the way the round is judged: most profit wins, but only
 * among the entries that stayed inside the round's safety criteria. Entries
 * that miss one stay on the board, below everyone who qualified, with the
 * reason attached — removing them would hide the very thing the criteria
 * exist to make visible.
 *
 * A criterion the round did not set is not applied. A criterion we cannot
 * measure for an entry yet (tradeDays, until the EA build that counts days
 * reaches it) is not held against that entry either: a rule nobody can see
 * their own number for is not a rule, it is a trap.
 */
export function rankBoard(rows: BoardRow[], lim: ContestLimits): BoardRow[] {
  const now = Date.now()
  const judged = rows.map(r => {
    const why: string[] = []
    const staleFor = silentHours(r.lastSeen, lim.startAt, lim.endAt, now)
    //  An account that is gone cannot win on a number that outlived it.
    //  This is not one of the round's optional criteria — it is true in
    //  every round, including the ones that set no criteria at all.
    if (r.status === "blown") why.push("blown")
    if (typeof lim.ddLimitPct === "number" && lim.ddLimitPct > 0
        && typeof r.maxDDPct === "number" && r.maxDDPct > lim.ddLimitPct) why.push("dd")
    //  The two "not enough yet" criteria. They are counted here but they do
    //  not cost anyone their place until the round is over — see `pending`.
    if (typeof lim.minTrades === "number" && lim.minTrades > 0
        && (r.trades ?? 0) < lim.minTrades) why.push("trades")
    if (typeof lim.minTradeDays === "number" && lim.minTradeDays > 0
        && typeof r.tradeDays === "number" && r.tradeDays < lim.minTradeDays) why.push("days")
    //  A number nobody has heard confirmed in half a day is not a standing,
    //  it is a guess. Two accounts in round 1 were still showing a profit
    //  days after they had been wiped out, because their owners had turned
    //  the EA off — the board was telling everyone else a lie it had no way
    //  of knowing was a lie. So the row stays, with the hours on it, and
    //  stops holding a rank until it reports again.
    //
    //  A row that has never reported at all is left alone: it carries no
    //  number to be wrong about, and the table already says it is waiting.
    if (typeof lim.staleHours === "number" && lim.staleHours > 0
        && typeof staleFor === "number" && staleFor >= lim.staleHours) why.push("stale")
    //  A minimum that is still reachable is not a verdict.
    //
    //  Round 2 asks for 6 trading days and 50 orders, and on its second
    //  morning every single entry was short of six days — so every row
    //  failed, nobody held a rank, the numbers column was a column of
    //  dashes and the podium did not render at all. A board cannot spend
    //  five days telling eighteen people they are all out of the running
    //  for not yet having done something the calendar will not let them do.
    //
    //  So these two are set aside while the round is running and bite the
    //  moment it ends, which is when they were always meant to. The rule is
    //  printed above the table throughout, so nobody is surprised by it.
    //  Drawdown is not in this group: a limit once passed stays passed.
    const live = lim.endAt ? now < Date.parse(lim.endAt) : true
    const biting = live ? why.filter(w => w !== "trades" && w !== "days") : why
    return {
      ...r, staleFor, why,
      ok: biting.length === 0,
      silent: why.includes("stale") || !r.lastSeen,
    }
  })
  //  Three bands, and profit decides the order inside each.
  //
  //    0  in the running
  //    1  out of the running, but still reporting — a blown account, a
  //       drawdown already past the limit. The board knows what happened.
  //    2  silent. Nobody has confirmed a figure on this row, so it cannot
  //       sit above a contestant whose loss we can actually see.
  const band = (r: BoardRow) => (r.silent ? 2 : r.ok ? 0 : 1)
  return judged.sort((a, b) =>
    band(a) - band(b) || (b.profit ?? -Infinity) - (a.profit ?? -Infinity))
}

//  How many people are in this round — the number the seat counter, the
//  register page and the history list all mean when they say "entries".
//
//  It counts the same rows `liveEntryCount` does, and that is the point: for
//  a while it counted every row ever created, so a round with two cancelled
//  entries and one disqualified showed 20/20 and said "full" while
//  registration was still accepting people (seen 2026-11-21). Two counts of
//  the same thing will drift; there is one.
export async function entryCount(contestId: string): Promise<number> {
  return liveEntryCount(contestId)
}

/**
 * How long a cancelled entry keeps its seat (owner's rule, 2026-12-08).
 *
 * Cancelling says "your details are wrong, send them again" — so the seat
 * has to still be there when they do. It cannot be there forever either, or
 * one careless form holds a place nobody is using for the rest of the round.
 * One day: long enough to read the message, short enough that the seat is
 * back in the room the next morning. One number, changed here.
 */
export const CANCEL_GRACE_MS = 24 * 60 * 60 * 1000

type SeatRow = { status?: string; cancelledAt?: string; ownerEmailHash?: string }

/**
 * When a cancelled entry's seat goes back into the room, or null if it is
 * not being held at all — because the entry was never cancelled, because
 * the stamp is missing, or because that person has already registered again
 * and is holding a seat with the new entry instead.
 */
export function seatHeldUntil(r: SeatRow, livingOwners?: Set<string>): number | null {
  if (r.status !== "cancelled" || !r.cancelledAt) return null
  if (livingOwners && r.ownerEmailHash && livingOwners.has(r.ownerEmailHash)) return null
  const at = Date.parse(r.cancelledAt)
  return Number.isFinite(at) ? at + CANCEL_GRACE_MS : null
}

/** Entries that still hold a seat. */
export async function liveEntryCount(contestId: string): Promise<number> {
  //  A seat is held by an entry that is still in the running, and for one
  //  day more by an entry that was cancelled — cancelling is an invitation
  //  to send the form again, and a seat already taken by somebody else is
  //  not much of an invitation (owner's rule, 2026-12-08).
  //
  //  A disqualified entry gives its seat back at once (owner's rule,
  //  2026-11-21 — before that the round stayed full one person short).
  //  Giving the seat back is not the same as letting that person back in:
  //  the duplicate check below still counts a disqualified entry, so the
  //  seat opens for someone new while the disqualified one stays out.
  return memo(`contest:live:${contestId}`, 30_000, async () => {
    const rows = await sanityWrite.fetch<SeatRow[]>(
      `*[_type == "contestEntry" && contest._ref == $id]{ status, cancelledAt, ownerEmailHash }`,
      { id: contestId }
    ) ?? []
    //  Somebody who has already come back holds their seat with the new
    //  entry. Counting the cancelled one as well would spend two seats on
    //  one person and close the round early.
    const living = new Set(
      rows.filter(r => r.status !== "cancelled" && r.status !== "disqualified")
          .map(r => r.ownerEmailHash ?? "")
    )
    const now = Date.now()
    return rows.filter(r => {
      if (r.status !== "cancelled" && r.status !== "disqualified") return true
      const until = seatHeldUntil(r, living)
      return until !== null && now < until
    }).length
  })
}

/**
 * Is this person on the block list?
 *
 * Any one of the three matching is enough. They are compared as blind
 * indexes, so this answers "is it the same phone" without the dataset — which
 * is public — ever holding the number itself. A block is not tied to a round:
 * the owner's rule is that a blocked person cannot enter again at all.
 */
export async function isBlocked(
  keys: { emailHash?: string; phoneHash?: string; mtLogin?: string }
): Promise<boolean> {
  const n = await sanityWrite.fetch<number>(
    `count(*[_type == "contestBlock" && (
       (defined($email) && ownerEmailHash == $email) ||
       (defined($phone) && contactHash == $phone) ||
       (defined($login) && mtLogin == $login)
     )])`,
    {
      email: keys.emailHash || null,
      phone: keys.phoneHash || null,
      login: keys.mtLogin || null,
    }
  )
  return n > 0
}

/** This user's entry in this round, or null. Includes the code: it is theirs. */
export async function myEntry(email: string, contestId: string) {
  // A person who had an entry cancelled and registered again owns two
  // documents. The live one is the answer; the cancelled one is history.
  const entry = await sanityWrite.fetch<any>(
    `*[_type == "contestEntry" && contest._ref == $id && ownerEmailHash == $hash && status != "cancelled"]
      | order(_createdAt desc)[0]{
       _id, entryNo, displayName, mtLogin, mtServer, entryCodeEnc, status, lastSeen,
       profit, profitPct, equity
     }`,
    { id: contestId, hash: blindIndex(email, "contestOwner") }
  )
  // The code is unsealed only here, for the one person it belongs to.
  return entry ? { ...entry, entryCode: codeOf(entry) } : null
}

// ── Entry code ───────────────────────────────────────────────────────────────
// Eight characters, no dashes, from an alphabet with the look-alikes removed
// (no O/0, I/1, S/5). People retype this off a web page into an MT5 input box,
// and the dashboard-key incident of 2026-11-16 was exactly this class of
// problem: the string the human types has to be the string the EA signs with,
// with nothing in between that can be written two ways.
const ALPHABET = "ABCDEFGHJKLMNPQRTUVWXYZ2346789"

export function newEntryCode(): string {
  let s = ""
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)]
  return s
}

/** Upper-cased, stripped of everything that is not in the alphabet's range. */
export const normCode = (code: string) =>
  String(code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "")

/** SHA256(body + code) — the signature the contest EA sends in X-RM-Sign. */
export const signBody = (body: string, code: string) =>
  createHash("sha256").update(body + code, "utf8").digest("hex")

// ── Registration ─────────────────────────────────────────────────────────────

export type RegisterInput = {
  contestId: string
  email: string
  displayName: string
  contact: string
  country: string
  mtLogin: string
  mtServer: string
  /** Chosen animal mark, or empty to let the board derive one. */
  avatar?: string
  startBalance: number
  /** Read-only MT5 password, so the account can be checked before approval. */
  investor: string
  /** Caller's IP, kept only as a one-way index for spotting duplicates. */
  ip?: string
}

// ── Sealed storage ──────────────────────────────────────────────────────────
// This Sanity dataset is PUBLIC (see lib/pii.ts). An entry code in the clear
// would let anyone post results as that contestant, and an investor password
// in the clear would hand out read access to their account. Both are sealed
// with AES-GCM before they are written; the email is a blind index for
// lookups plus a sealed copy.
//
// What stays readable is only what the leaderboard shows anyway: display
// name, MT5 login, country, and the numbers.

export function codeOf(entry: { entryCodeEnc?: string }): string {
  if (!entry?.entryCodeEnc) return ""
  try { return decryptPII(entry.entryCodeEnc) } catch { return "" }
}

/** The Google address this entry registered with. Admin and server only. */
export function ownerEmailOf(entry: { ownerEmailEnc?: string }): string {
  if (!entry?.ownerEmailEnc) return ""
  try { return decryptPII(entry.ownerEmailEnc) } catch { return "" }
}

export function investorOf(entry: { investorEnc?: string }): string {
  if (!entry?.investorEnc) return ""
  try { return decryptPII(entry.investorEnc) } catch { return "" }
}

export type RegisterResult =
  | { ok: true; code: string; entryNo: number; earlyBird: boolean }
  | { ok: false; reason: "already-registered" | "login-taken" | "phone-taken" | "closed" | "full" | "blocked" }

/**
 * Register one contestant.
 *
 * Two uniqueness rules, both checked here rather than in the route so a second
 * caller (admin tooling, a later signup page) cannot skip them: one entry per
 * Google account per round, and one entry per MT5 login per round. The MT5
 * check is the one that matters — a second Google account is free, a second
 * demo account with the same login number does not exist.
 */
export async function registerEntry(input: RegisterInput): Promise<RegisterResult> {
  const { contestId, email, mtLogin } = input

  //  Through `dated`, never raw: a round's phase is a function of the clock,
  //  not a field anybody sets. Reading the document straight from Sanity gave
  //  back an empty status and turned every registration into "closed" while
  //  the page beside it said the round was open.
  const contest = dated(await sanityWrite.fetch<Contest | null>(
    `*[_type == "contest" && _id == $id][0]{${CONTEST_FIELDS}}`, { id: contestId }
  ))
  if (!contest || !registrationOpen(contest)) return { ok: false, reason: "closed" }

  // Three uniqueness checks, because the first two are cheap to defeat: a new
  // Gmail is free and Exness hands out demo accounts without limit. A phone
  // number is the one thing in this list that costs something to obtain, so
  // it is the check that actually bites.
  const emailHash = blindIndex(email, "contestOwner")
  const phoneHash = blindIndex(input.contact, "contestPhone")
  const ipHash = input.ip ? blindIndex(input.ip, "contestIp") : ""

  // The block list is checked before anything else and spans every round:
  // being told "this number is already registered" would invite another
  // number, which is exactly what a blocked person would try next.
  if (await isBlocked({ emailHash, phoneHash, mtLogin })) {
    return { ok: false, reason: "blocked" }
  }

  // A cancelled entry is not in the round any more, so it must not stand in
  // the way of the same person registering again — that is the whole point of
  // cancelling rather than disqualifying. Disqualified entries DO still count:
  // the rule the owner set is that cheating costs the seat.
  const dupe = await sanityWrite.fetch<{ mine: number; login: number; phone: number }>(
    `{
      "mine":  count(*[_type == "contestEntry" && contest._ref == $id && status != "cancelled" && ownerEmailHash == $hash]),
      "login": count(*[_type == "contestEntry" && contest._ref == $id && status != "cancelled" && mtLogin == $login]),
      "phone": count(*[_type == "contestEntry" && contest._ref == $id && status != "cancelled" && contactHash == $phone])
    }`,
    { id: contestId, hash: emailHash, login: mtLogin, phone: phoneHash }
  )
  if (dupe.mine > 0) return { ok: false, reason: "already-registered" }
  if (dupe.login > 0) return { ok: false, reason: "login-taken" }
  if (dupe.phone > 0) return { ok: false, reason: "phone-taken" }

  // Seats are counted as entries that still hold one. A cancelled entry gave
  // its seat back, so it must not keep the round looking full.
  const taken = await liveEntryCount(contestId)
  if (contest.maxEntries && taken >= contest.maxEntries) return { ok: false, reason: "full" }

  // The number is the registration order and must never repeat, so it comes
  // from the highest one issued rather than from how many entries exist: a
  // cancelled #4 keeps its number and the next person is #16, not #15 again.
  const highest = await sanityWrite.fetch<number>(
    `math::max(*[_type == "contestEntry" && contest._ref == $id && defined(entryNo)].entryNo)`, { id: contestId }
  )
  const entryNo = (highest ?? 0) + 1
  const code = newEntryCode()

  await sanityWrite.create({
    _type: "contestEntry",
    contest: { _type: "reference", _ref: contestId },
    entryNo,
    ownerEmailHash: emailHash,
    ownerEmailEnc: encryptPII(email),
    displayName: input.displayName,
    contactEnc: encryptPII(input.contact),
    contactHash: phoneHash,
    ipHash: ipHash || undefined,
    country: input.country,
    avatar: input.avatar || undefined,
    mtLogin,
    mtServer: input.mtServer,
    startBalance: input.startBalance,
    entryCodeEnc: encryptPII(code),
    investorEnc: input.investor ? encryptPII(input.investor) : undefined,
    status: "pending",
    profit: 0,
    profitPct: 0,
    trades: 0,
  } as any)

  // entryNo is a convenience for display. The perk is decided by creation
  // order, which Sanity timestamps for us, so two people registering in the
  // same second cannot both think they are number five.
  const earlyBird = entryNo <= (contest.earlyBirdCount ?? 0)
  return { ok: true, code, entryNo, earlyBird }
}

/** Creation-ordered logins that earned the early-bird perk, for the admin. */
export async function earlyBirdWinners(contestId: string, howMany: number) {
  if (howMany <= 0) return []
  const rows = await sanityWrite.fetch<Array<{ displayName: string; mtLogin: string; contactEnc?: string }>>(
    `*[_type == "contestEntry" && contest._ref == $id] | order(_createdAt asc)[0...$n]{
       displayName, mtLogin, contactEnc
     }`,
    { id: contestId, n: howMany }
  )
  return rows.map(r => ({
    displayName: r.displayName,
    mtLogin: r.mtLogin,
    contact: r.contactEnc ? decryptPII(r.contactEnc) : "",
  }))
}

/**
 * The three the owner declared, straight from the round document.
 *
 * Deliberately WITHOUT the fallback `podiumOf` has. The results page must
 * never infer a winner from the board: the board is what got round 1 wrong,
 * where two wiped-out accounts were still showing a profit. A place the
 * owner did not fill stays empty, and the page says so.
 */
export function declaredWinners(contest: Contest): Array<{
  place: number; displayName: string; mtLogin?: string; country?: string
  avatar?: string; profit?: number; note?: string
}> {
  return (contest.winners ?? [])
    .filter(w => w.entry && (w.place ?? 0) >= 1 && (w.place ?? 0) <= 3)
    .map(w => ({
      place: w.place as number,
      displayName: w.entry?.displayName ?? "—",
      mtLogin: w.entry?.mtLogin,
      country: w.entry?.country,
      avatar: w.entry?.avatar,
      //  The checked figure wins over the one the EA last pushed.
      profit: typeof w.verifiedProfit === "number" ? w.verifiedProfit : w.entry?.profit,
      note: w.note,
    }))
    .sort((a, b) => a.place - b.place)
}

/**
 * Is this round showing its results page?
 *
 * Both halves are required: the switch the owner ticks, and at least one
 * declared winner. A tick with an empty winners list would publish a podium
 * of three empty plinths, which is not a result — it is a mistake nobody
 * would notice until a contestant asked where their name went.
 */
export function showsResults(contest: Contest): boolean {
  return contest.resultsPublished === true && declaredWinners(contest).length > 0
}

/**
 * The top three of a round, for the archive card.
 *
 * Reads the admin's verified winners when they exist and falls back to the
 * board's own order when they do not — a round that has just closed has a
 * result days before anyone has checked it, and showing nothing until then
 * makes the archive look empty at exactly the moment people look at it.
 */
export async function podiumOf(contest: Contest): Promise<Array<{
  place: number; displayName: string; mtLogin?: string; country?: string
  avatar?: string; profit?: number; verified: boolean
}>> {
  const verified = (contest.winners ?? [])
    .filter(w => w.entry)
    .sort((a, b) => (a.place ?? 9) - (b.place ?? 9))
    .slice(0, 3)
  if (verified.length) {
    return verified.map((w, i) => ({
      place: w.place ?? i + 1,
      displayName: w.entry?.displayName ?? "\u2014",
      mtLogin: w.entry?.mtLogin,
      country: w.entry?.country,
      avatar: w.entry?.avatar,
      profit: w.verifiedProfit ?? w.entry?.profit,
      verified: true,
    }))
  }
  const rows = await leaderboard(contest._id)
  return rows.slice(0, 3).map((r, i) => ({
    place: i + 1,
    displayName: r.displayName,
    mtLogin: r.mtLogin,
    country: r.country,
    avatar: r.avatar,
    profit: r.profit,
    verified: false,
  }))
}
