import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { loadForRead, markWatching, readSeries, watchedCommand, pendingCommand, emailOf, beatSeconds } from "@/lib/semi/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

//  When each account's watchUntil was last written, per instance.
const watchPinged: Map<string, number> =
  (globalThis as any).__semiWatchPinged ?? ((globalThis as any).__semiWatchPinged = new Map())

// What the dashboard polls. Also the signal that someone is watching: every
// call extends watchUntil, which the EA reads in its next reply and speeds up
// to a 3-second heartbeat. Stop looking and it slows down on its own.
export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  const email = session?.user?.email
  if (!email) return NextResponse.json({ error: "sign in first" }, { status: 401 })

  const url = new URL(req.url)
  const account = url.searchParams.get("acc")?.trim()
  const waiting = url.searchParams.get("w") === "1"
  //  The page says so when it is polling from a tab nobody is looking at.
  const background = url.searchParams.get("bg") === "1"
  if (!account) return NextResponse.json({ error: "missing acc" }, { status: 400 })

  //  loadForRead, not load: this instance may have cached the document hours
  //  ago and would otherwise answer the first poll of a page with the settings
  //  as they stood back then.
  const entry = await loadForRead(account)
  if (!entry) return NextResponse.json({ error: "account not found" }, { status: 404 })
  //  emailOf(), because a sealed account has no plaintext ownerEmail.
  if (emailOf(entry.doc) !== email) {
    // Same answer as "not found" on purpose: never confirm that an account
    // number exists to someone who does not own it.
    return NextResponse.json({ error: "account not found" }, { status: 404 })
  }

  //  The watch ping is a write. Polling every 3 seconds wrote it twenty
  //  times a minute to keep a flag alive for twenty seconds, so it is
  //  refreshed on a timer instead. Fire and forget: a failed ping must
  //  not fail the read.
  //
  //  Not written at all for a hidden tab, and that is the point of `bg`.
  //  The ping is what holds the EA on its 3-second beat, so a dashboard
  //  left open in a background tab for a week held one there for a week:
  //  the page kept polling (slowly, but it kept polling), every poll
  //  renewed the flag, and the EA went on pushing twenty times a minute
  //  for a screen nobody had looked at since Tuesday. A tab that is not
  //  on screen is not watching, so the flag lapses, the EA falls to its
  //  15-second tier, and returning to the tab picks the fast beat back up
  //  within one of those.
  const now = Date.now()
  if (!background && (watchPinged.get(account) ?? 0) < now - 30_000) {
    watchPinged.set(account, now)
    markWatching(account).catch(() => {})
  }

  const beat = beatSeconds(entry)
  const last = entry.doc.lastSeen ? Date.parse(entry.doc.lastSeen) : 0
  const ageSec = last ? Math.round((Date.now() - last) / 1000) : null

  return NextResponse.json({
    account,
    owner: entry.doc.ownerName ?? null,
    //  Alive, judged against the beat this EA was actually told to keep.
    //  The old flat 90s dated from when the slowest beat was 30s; once the
    //  idle tiers arrived an EA calling in every 120s as instructed read as
    //  OFFLINE for a quarter of its cycle — and the page disables every
    //  control while it believes the EA is offline, so the owner watched the
    //  buttons go dead and come back for no reason they could see.
    //  Two missed beats plus a grace, and never less than three minutes.
    online: ageSec !== null && ageSec < Math.max(beat * 2 + 30, 180),
    //  So the page can wait as long as this EA's own rhythm deserves instead
    //  of giving up on every command after ten seconds.
    beat,
    ageSec,
    state: entry.state ?? null,
    rounds: (entry.doc.rounds ?? []).slice(-50).reverse(),
    series: readSeries(entry),
    //  Re-reading the command queue from Sanity is only worth a request
    //  while the browser is actually waiting for one to be picked up.
    //  The page says so with ?w=1; otherwise the cached view answers.
    pendingCmd: waiting
      ? await watchedCommand(account, entry)
      : pendingCommand(entry)?.cmd ?? null,
  })
}
