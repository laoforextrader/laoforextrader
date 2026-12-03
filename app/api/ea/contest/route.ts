import { NextResponse } from "next/server"
import { currentContest, signBody, normCode, ownerEmailOf } from "@/lib/contest/store"
import { autoLink } from "@/lib/semi/store"
import { memo } from "@/lib/memo"
import { applyHeartbeat, entryByLogin, rankOf, type EaPayload } from "@/lib/contest/ea"
import { notifyEaConnected } from "@/lib/contest/notify"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// The contest EA's heartbeat: one POST a minute per contestant.
//
// Auth is the same scheme as the Semi dashboard — the entry code never
// travels, only SHA256(body + code) in X-RM-Sign — with one difference that
// matters here: the code is issued by the website, so a contestant cannot
// claim an account that is not theirs by typing a number. The signature only
// verifies against the code we gave them for the login they registered.
export async function POST(req: Request) {
  const login = req.headers.get("x-rm-account")?.trim()
  const sign = req.headers.get("x-rm-sign")?.trim().toLowerCase()
  if (!login || !sign) {
    return NextResponse.json({ error: "missing account or signature" }, { status: 400 })
  }

  const raw = await req.text()
  if (raw.length > 64_000) {
    return NextResponse.json({ error: "payload too large" }, { status: 413 })
  }

  const contest = await currentContest()
  if (!contest || contest.status === "done") {
    return NextResponse.json({ error: "no round is running" }, { status: 404 })
  }

  const entry = await entryByLogin(contest._id, login)
  if (!entry?.entryCode) {
    return NextResponse.json({ error: "account not registered for this round" }, { status: 404 })
  }
  if (entry.status === "disqualified") {
    return NextResponse.json({ error: "entry disqualified" }, { status: 403 })
  }

  // Compared against the code as stored and as normalised, so a code that was
  // saved with a stray space or dash still verifies. Only the shape is
  // forgiven, never the characters — the dashKey incident of 2026-11-16 is
  // what this guards against.
  const code = entry.entryCode as string
  if (signBody(raw, code) !== sign && signBody(raw, normCode(code)) !== sign) {
    return NextResponse.json({ error: "bad signature" }, { status: 401 })
  }

  let body: EaPayload
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 })
  }

  // Replay guard. The EA stamps UTC (TimeGMT); broker server time runs hours
  // off and silently failed every push when the Semi dashboard tried it.
  const ts = Number(body?.ts) * 1000
  const skew = ts ? Math.abs(Date.now() - ts) : 0
  if (ts && skew > 30 * 60 * 1000) {
    return NextResponse.json({
      error: "stale timestamp — send ts as UTC (TimeGMT), or fix the clock",
      skewMinutes: Math.round(skew / 60000),
    }, { status: 400 })
  }

  const saved = await applyHeartbeat(entry, contest, body)

  // Link this account to the Semi dashboard using the key the EA just sent.
  // Best-effort and never fails the beat: the ranking does not depend on it,
  // and the next heartbeat is a minute away.
  //  Once per login per six hours, not once per beat: linking is a read
  //  and sometimes a write, and the answer is the same every minute for
  //  days on end. Six hours is short enough that a rebuilt VPS with a new
  //  key still heals itself the same day.
  const dashKey = String(body?.dash?.key ?? "").trim()
  if (dashKey) {
    void memo(`semi:link:${login}:${dashKey}`, 6 * 3600_000, () =>
      autoLink(login, dashKey, ownerEmailOf(entry), entry.displayName))
      .then(r => {
        if (r === "created" || r === "relinked") {
          console.log(`[contest] MT5 ${login}: dashboard ${r}`)
        } else if (r === "owned-by-other") {
          console.warn(`[contest] MT5 ${login}: dashboard account belongs to another user`)
        }
      })
      .catch(() => {})
  }

  // First time this entry has ever reported: tell the owner, once, with the
  // approval checks already run. Best-effort on purpose — a Telegram outage
  // must not fail a heartbeat that has already been recorded.
  if (saved.firstBeat) {
    void notifyEaConnected(contest, entry._id, login, body).catch(() => {})
  }

  const { rank, entries } = await rankOf(contest._id, entry._id, saved.profit)
  const endsAtMs = contest.endAt ? Date.parse(contest.endAt) : NaN
  const endingSoon = Number.isFinite(endsAtMs)
    && endsAtMs - Date.now() < 2 * 60 * 60 * 1000
    && endsAtMs > Date.now()

  return NextResponse.json({
    ok: true,
    rank,
    entries,
    profit: +saved.profit.toFixed(2),
    status: saved.status,
    endsAt: contest.endAt,
    startsAt: contest.startAt,
    // Epoch seconds as well as the ISO strings: MQL5 has no date parser, and
    // the EA was reading endsAt with StringToInteger, which turns
    // "2026-11-24T..." into 2026. Seconds are what it can actually use.
    startsAtTs: contest.startAt ? Math.floor(Date.parse(contest.startAt) / 1000) : 0,
    endsAtTs: contest.endAt ? Math.floor(Date.parse(contest.endAt) / 1000) : 0,
    // The panel locks itself on this, so the owner can move the start date in
    // Sanity without anyone reinstalling an EA. Open only while the round is
    // actually running: before the start there is nothing to trade for, and a
    // trade placed early is the one thing the approval screen checks for.
    locked: contest.status !== "live" ||
            (!!contest.startAt && Date.now() < Date.parse(contest.startAt)),
    // So the EA can show "3 days left" without trusting the local clock.
    serverTime: Math.floor(Date.now() / 1000),
    //  How often to call back. Every call is an invocation of this function,
    //  and the platform's ceiling pauses the whole site rather than billing
    //  for it, so the rate belongs on this side where it can be changed
    //  without twenty people reinstalling an EA. Before the gun there is
    //  nothing to report but "still alive"; while the round runs it matches
    //  how often the server stores a beat anyway (see applyHeartbeat).
    //  15 minutes (owner's call, 2026-12-03), with the last two hours of the
    //  round back at 5: the final standings should not be decided on numbers
    //  a quarter of an hour old.
    everySec: contest.status === "live" ? (endingSoon ? 300 : 900) : 900,
    // Anything the server wants the contestant to see on the panel.
    notice: saved.newFlags.length ? saved.newFlags[0].note : "",
  })
}
