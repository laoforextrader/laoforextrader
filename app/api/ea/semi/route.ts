import { NextResponse } from "next/server"
import { load, saveState, takeCommand, isWatched, watchedWithin, verifySignature, keyOf, type SemiRound } from "@/lib/semi/store"

const DAY_MS = 24 * 60 * 60 * 1000

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// The EA's single round trip: it posts its state and gets back whatever the
// dashboard queued for it, in the same response.
//
// Why one request and not two: MQL5's WebRequest blocks the EA thread while it
// waits. Two calls (push state, then poll for commands) block it twice per
// beat. Merged, the command latency equals the heartbeat interval for free.
//
// Auth: the EA never sends the dashboard key. It sends SHA256(body + key) in
// X-RM-Sign, and we recompute it from the key the owner typed when linking the
// account. A leaked request body therefore proves nothing and replays nothing
// new (ts is checked below).
export async function POST(req: Request) {
  const account = req.headers.get("x-rm-account")?.trim()
  const sign = req.headers.get("x-rm-sign")?.trim().toLowerCase()
  if (!account || !sign) {
    return NextResponse.json({ error: "missing account or signature" }, { status: 400 })
  }

  // Read the body as text: the signature covers these exact bytes.
  const raw = await req.text()
  if (raw.length > 64_000) {
    return NextResponse.json({ error: "payload too large" }, { status: 413 })
  }

  const entry = await load(account)
  //  keyOf, not doc.dashKey: a sealed account has no plaintext key, and
  //  reading the old field told every EA on a newly linked account that it
  //  was not linked — while the website showed it linked.
  if (!entry || !keyOf(entry.doc)) {
    // Not linked yet — the owner has to sign in on the site and enter the key.
    return NextResponse.json({ error: "account not linked" }, { status: 404 })
  }

  // Forgives only the dash form of the stored key, and repairs it in passing
  // - see verifySignature.
  if (!(await verifySignature(account, entry, raw, sign))) {
    return NextResponse.json({ error: "bad signature" }, { status: 401 })
  }

  let body: any
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 })
  }

  // Replay guard. The EA stamps UTC (TimeGMT, not TimeCurrent — broker server
  // time runs hours off UTC and silently failed every push here). The window
  // is wide enough to tolerate a user's clock being out by half an hour, which
  // is common on home machines, while still refusing a captured old body.
  const ts = Number(body?.ts) * 1000
  const skew = ts ? Math.abs(Date.now() - ts) : 0
  if (ts && skew > 30 * 60 * 1000) {
    return NextResponse.json({
      error: "stale timestamp — send ts as UTC (TimeGMT), or fix the clock",
      skewMinutes: Math.round(skew / 60000),
    }, { status: 400 })
  }

  const rounds: SemiRound[] = Array.isArray(body?.rounds)
    ? body.rounds.filter((r: any) => r && typeof r.id === "number")
    : []

  const saved = await saveState(account, body, rounds)
  if (!saved) return NextResponse.json({ error: "account not linked" }, { status: 404 })

  const cmd = await takeCommand(account, saved)
  return NextResponse.json({
    id: cmd?.id ?? 0,
    cmd: cmd?.cmd ?? "",
    lot: cmd?.lot ?? 0,
    ackRound: saved.doc.ackRound ?? 0,
    watching: isWatched(saved),
    //  The push rate, set here rather than in the EA: a build that decides
    //  for itself can only be changed by reinstalling it.
    //
    //  Three tiers, measured on 2026-12-03: the EA channels were 22,691 of
    //  22,691 function invocations a day, which is the whole bill. Almost all
    //  of it came from accounts nobody was looking at.
    //    3s   someone has the dashboard open right now
    //    120s nobody now, but somebody did today - reopening the page then
    //         comes alive in two minutes, which is as long as anyone should
    //         wait for it
    //    900s nobody has opened this account's dashboard in a day. Pushing
    //         faster than this writes numbers no human will ever read.
    every: isWatched(saved) ? 3 : (watchedWithin(saved, DAY_MS) ? 120 : 900),
  })
}
