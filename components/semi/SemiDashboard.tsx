"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { DICT, LANGS, LANG_LABEL, pickLang, type Dict, type Lang } from "@/lib/semi/i18n"
import EquityChart, { type Sample } from "./EquityChart"

// The control panel. Polls /api/semi/state, which doubles as the "someone is
// watching" signal — the EA sees it in its next reply and speeds up to a
// 3-second heartbeat, so the poll interval here is what actually sets how live
// the screen feels. 3s while the tab is visible, paused when it is not: a
// hidden tab that keeps polling would hold the EA at its fastest rate for
// nothing.

type Side = {
  side: "BUY" | "SELL"; state: "IDLE" | "ACTIVE" | "STOPPED"
  level: number; lots: number; pl: number; scale: number; rounds: number
  be?: number; target?: number; toGo?: number; targetUsd?: number
}
type Snapshot = {
  acct?: { login?: string; name?: string; broker?: string; symbol?: string; digits?: number; algoOn?: boolean }
  money?: { balance?: number; equity?: number; floating?: number; freeMargin?: number }
  state?: {
    mode?: string; guardPct?: number; guardHit?: boolean; firstLot?: number
    gridPips?: number; scale?: number; fullBasketLots?: number; overCap?: boolean
    notify?: boolean; notifyReady?: boolean; gateBuy?: string; gateSell?: string
  }
  meters?: { trend?: string; trendForce?: number; trendMeter?: number; speed?: number; atr?: number; spread?: number }
  sides?: Side[]
  positions?: Array<{ t: number; side: string; lot: number; open: number; pl: number; at: number }>
}
type Round = { id: number; side: string; opened: number; closed: number; depth: number; lots: number; pl: number; by: string }
type Feed = {
  account: string; owner: string | null; online: boolean; ageSec: number | null
  //  Seconds between this EA's heartbeats, as the server last told it. 3 while
  //  somebody is watching, 120 or 900 once nobody is. How long a press may
  //  honestly be expected to take is a function of this and nothing else.
  beat?: number
  state: Snapshot | null; rounds: Round[]; pendingCmd: string | null
  series?: Sample[]
}

// One command may be in flight at a time, because the server queues one. The
// phases are what the button shows instead of freezing: the press registers at
// once ("sending"), then the bar waits out the EA's heartbeat ("queued"), then
// it closes. Nothing here blocks on a promise the user cannot see.
// A command that must not be sent twice. Only actions get one: they open or
// close real trades, so the button stays locked and the ring spins until the
// EA has taken the command off the queue.
type Pending = { cmd: string; lot: number; at: number; phase: "sending" | "queued" | "done" }

// What we are still waiting for the EA to echo back, for EVERY command. A
// setting shows its new value here immediately and reconciles in silence; if
// the echo never comes, this is what puts the real value back and says so.
type Wish = { cmd: string; lot: number; at: number }

// Settings can be optimistic — the worst case is a number on screen that goes
// back to what it was. Everything else moves money and cannot be.
const SETTINGS = new Set([
  "SET_LOT", "SET_GRID", "SET_GUARD", "SET_NOTIFY",
  "MODE_MANUAL", "MODE_SEMI", "MODE_AUTO",
])

// Has the EA's own state caught up with what the command asked for?
// true/false where the answer is in the snapshot, null where it is not — the
// ring must not claim "done" off the queue emptying alone, because that only
// proves the EA was handed the command, not that the panel on the VPS shows
// the new value.
function applied(p: Wish, st: any, sides: Side[]): boolean | null {
  const side = (s: "BUY" | "SELL") => sides.find(d => d.side === s)
  const near = (a?: number, b?: number) =>
    a !== undefined && a !== null && Math.abs(a - b!) < 1e-6
  if (p.cmd.startsWith("MODE_")) return (st.mode ?? "").toUpperCase() === p.cmd.slice(5)
  switch (p.cmd) {
    case "SET_LOT":    return near(st.firstLot, p.lot)
    case "SET_GRID":   return near(st.gridPips, p.lot)
    case "SET_GUARD":  return near(st.guardPct, p.lot)
    case "SET_NOTIFY": return (st.notify !== false) === (p.lot === 1)
    case "BUY":        return (side("BUY")?.level ?? 0) > 0
    case "SELL":       return (side("SELL")?.level ?? 0) > 0
    case "CLOSE_BUY":  return (side("BUY")?.level ?? 0) === 0
    case "CLOSE_SELL": return (side("SELL")?.level ?? 0) === 0
    case "CLOSE_ALL":  return (side("BUY")?.level ?? 0) === 0 && (side("SELL")?.level ?? 0) === 0
    case "STOP_BUY":   return side("BUY")?.state === "STOPPED"
    case "STOP_SELL":  return side("SELL")?.state === "STOPPED"
    default:           return null      // RESET: no single value to watch
  }
}

// Typed in, not only stepped. Defined out here on purpose: inside the
// dashboard it would be a new component on every 3-second poll, and React
// would throw away the half-typed number with it.
function Stepper({ label, value, cmd, step, min, max, dp, unit, busy, dirty, onSend }: {
  label: string; value: number; cmd: string; step: number; min: number; max: number
  dp: number; unit: string; busy: boolean; dirty: boolean
  onSend: (cmd: string, lot: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (n: number) => Math.min(max, Math.max(min, Number(n.toFixed(dp))))

  function commit() {
    const raw = draft
    setDraft(null)
    if (raw === null || raw.trim() === "") return
    const n = Number(raw.replace(",", "."))
    if (!Number.isFinite(n)) return
    const v = clamp(n)
    if (Math.abs(v - value) < 1e-9) return
    onSend(cmd, v)
  }

  return (
    <div className="rounded-bk border border-bk-line bg-bk-sunken p-2 text-center">
      <div className="text-[9px] font-bold uppercase tracking-[0.09em] text-fg-4">{label}</div>
      <div className="mt-1 flex items-center justify-between gap-1">
        <button type="button" disabled={busy} onClick={() => onSend(cmd, clamp(value - step))}
          className="h-6 w-6 shrink-0 rounded-bk border border-bk-line bg-bk-surface text-[14px] leading-none disabled:opacity-40">−</button>
        {draft === null ? (
          <button type="button" disabled={busy} onClick={() => setDraft(value.toFixed(dp))}
            title={dirty ? "waiting for the EA to confirm" : undefined}
            className={`min-w-0 flex-1 font-mono text-[12.5px] font-bold tabular-nums underline decoration-dotted decoration-from-font underline-offset-4 disabled:opacity-40 ${
              dirty ? "text-accent" : ""}`}>
            {value.toFixed(dp)}{unit}
          </button>
        ) : (
          <input autoFocus type="text" inputMode="decimal" value={draft}
            onChange={e => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={e => {
              if (e.key === "Enter") { e.currentTarget.blur() }
              if (e.key === "Escape") { setDraft(null) }
            }}
            className="min-w-0 w-full flex-1 rounded-bk border border-accent bg-bk-surface px-1 py-0.5 text-center font-mono text-[12.5px] font-bold tabular-nums outline-none" />
        )}
        <button type="button" disabled={busy} onClick={() => onSend(cmd, clamp(value + step))}
          className="h-6 w-6 shrink-0 rounded-bk border border-bk-line bg-bk-surface text-[14px] leading-none disabled:opacity-40">+</button>
      </div>
    </div>
  )
}

const money = (n: number | undefined, d = 2) =>
  n === undefined || n === null || Number.isNaN(n)
    ? "—"
    : (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })

// These four live out here, not inside SemiDashboard, for the same reason
// Stepper does: a component declared inside another is a *new component type*
// on every render, so React throws the old subtree away and mounts a fresh
// one. For <details> that meant the card snapped shut again the instant the
// next poll landed — which, at 800ms, was immediately.
function Chip({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
      ok ? "bg-ok-soft text-ok" : "bg-bk-sunken text-fg-4 border border-bk-line"}`}>
      <i className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-ok" : "bg-fg-4"}`} />{children}
    </span>
  )
}

//  The whole report of a command in flight: one ring next to LIVE. A banner
//  across the controls was read as the page itself being slow, when the wait
//  is just the EA's next heartbeat. Failures still speak — as a toast.
function Spin({ pending }: { pending: Pending | null }) {
  if (!pending) return null
  const done = pending.phase === "done"
  return (
    <span title={pending.cmd}
      className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
        done ? "border-ok bg-ok" : "animate-spin border-accent border-t-transparent"}`} />
  )
}

function Meter({ label, frac, value, color, bipolar }: {
  label: string; frac: number; value: React.ReactNode; color: string; bipolar?: boolean
}) {
  const w = Math.min(Math.abs(frac), 1) * (bipolar ? 50 : 100)
  const left = bipolar ? (frac >= 0 ? 50 : 50 - w) : 0
  return (
    <div className="grid grid-cols-[52px_1fr_84px] items-center gap-2">
      <span className="text-[11px] text-bk-muted">{label}</span>
      <span className="relative block h-1.5 overflow-hidden rounded-full bg-bk-track">
        <i className="absolute inset-y-0 block rounded-full" style={{ left: `${left}%`, width: `${w}%`, background: color }} />
      </span>
      <span className="text-right font-mono text-[11px] tabular-nums">{value}</span>
    </div>
  )
}

function SideCard({ d, t, busy, onSend }: {
  d: Side; t: Dict; busy: boolean; onSend: (cmd: string, lot?: number) => void
}) {
    const isBuy = d.side === "BUY"
    const label = d.state === "ACTIVE" ? t.active : d.state === "STOPPED" ? t.stopped : t.idle
    return (
      <details className="rounded-bk border border-bk-line bg-bk-sunken">
        <summary className="flex cursor-pointer list-none items-center gap-2 p-2.5">
          <b className={`text-[11.5px] font-extrabold tracking-wider ${isBuy ? "text-ok" : "text-bad"}`}>{d.side}</b>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
            d.state === "ACTIVE" ? "bg-accent-soft text-accent-ink"
            : d.state === "STOPPED" ? "bg-warn-soft text-warn" : "bg-bk-surface text-fg-4 border border-bk-line"}`}>{label}</span>
          {d.level > 0
            ? <>
                <span className="font-mono text-[11.5px] tabular-nums">Lv{d.level} · {d.lots.toFixed(2)}L</span>
                <span className={`ml-auto font-mono text-[11.5px] tabular-nums ${d.pl >= 0 ? "text-ok" : "text-bad"}`}>{money(d.pl)}</span>
              </>
            : <span className="ml-auto font-mono text-[11.5px] text-fg-4">{t.flat}</span>}
        </summary>
        {d.level > 0 && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 px-2.5 pb-2 text-[11px] text-bk-muted">
            <span className="flex justify-between">{t.be}<b className="font-mono text-fg">{d.be?.toFixed(2) ?? "—"}</b></span>
            <span className="flex justify-between">{t.target}<b className="font-mono text-fg">{d.target?.toFixed(2) ?? money(d.targetUsd)}</b></span>
            <span className="flex justify-between">{t.toGo}<b className="font-mono text-fg">{d.toGo != null ? `${d.toGo}p` : "—"}</b></span>
            <span className="flex justify-between">{t.lots}<b className="font-mono text-fg">{d.lots.toFixed(2)}</b></span>
          </div>
        )}
        <div className="flex gap-1.5 px-2.5 pb-2.5">
          <button disabled={busy} onClick={() => onSend(isBuy ? "CLOSE_BUY" : "CLOSE_SELL")}
            className="flex-1 rounded-bk border border-bk-line bg-bk-surface py-1.5 text-[11.5px] font-bold disabled:opacity-40">{t.close}</button>
          <button disabled={busy} onClick={() => onSend(isBuy ? "STOP_BUY" : "STOP_SELL")}
            className="flex-1 rounded-bk border border-bk-line bg-bk-surface py-1.5 text-[11.5px] font-bold disabled:opacity-40">{t.stop}</button>
        </div>
      </details>
    )
  }

export default function SemiDashboard({ account, email }: { account: string; email?: string | null }) {
  const [lang, setLang] = useState<Lang>("en")
  const [feed, setFeed] = useState<Feed | null>(null)
  // The sign-in can expire while this tab sits open. The poll is what finds
  // out (401), and until the user signs in again every control is dead — so
  // say so on screen instead of letting presses fail one by one.
  const [authLost, setAuthLost] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  const [wish, setWish] = useState<Wish | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [tab, setTab] = useState<"dash" | "hist">("dash")
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const router = useRouter()
  //  Right after a command, look more often: the answer usually lands inside
  //  two beats and 3-second polling was adding a second of nothing to every
  //  press. Back to the normal rate on its own.
  const fastUntil = useRef(0)
  //  The newest EA stamp this screen has shown. A snapshot older than this is
  //  thrown away: the live state lives in whichever serverless instance the
  //  EA last pushed to, so two polls a second apart can legitimately come back
  //  with two different ages, and letting the older one through is what made
  //  the mode and the side cards flip back and forth.
  const seenTs = useRef(0)
  //  True while a command is in the air. Read inside the poll loop, so it is a
  //  ref rather than state: the loop must not be rebuilt every time it flips.
  const waiting = useRef(false)
  const t = DICT[lang]
  //  every control reads this, so the name stays `busy`
  const busy = pending !== null && pending.phase !== "done"

  useEffect(() => {
    try { setLang(pickLang(localStorage.getItem("semi.lang"))) } catch {}
  }, [])
  const chooseLang = (l: Lang) => {
    setLang(l)
    try { localStorage.setItem("semi.lang", l) } catch {}
  }

  const poll = useCallback(async () => {
    try {
      //  `w=1` asks the server to re-read the command queue, which costs it
      //  a round trip to the database. Only worth it while we are actually
      //  waiting for the EA to pick something up.
      const w = waiting.current ? "&w=1" : ""
      //  `bg=1` says this tab is not on screen, which stops the server
      //  counting the poll as somebody watching. A tab left open behind
      //  another window used to hold the EA on its 3-second beat for as
      //  long as the tab existed; now the beat drops on its own and comes
      //  back when the tab does.
      const bg = document.visibilityState !== "visible" ? "&bg=1" : ""
      const r = await fetch(`/api/semi/state?acc=${encodeURIComponent(account)}${w}${bg}`, { cache: "no-store" })
      if (r.status === 401) setAuthLost(true)
      else if (r.ok) {
        setAuthLost(false)
        const j: Feed & { state?: (Snapshot & { ts?: number }) | null } = await r.json()
        const ts = Number(j.state?.ts ?? 0)
        if (ts && ts < seenTs.current) {
          //  An older copy of the account. The command queue is read from the
          //  shared store on every request, so that part is still current and
          //  worth taking; the stale snapshot behind it is not.
          setFeed(f => (f ? { ...f, pendingCmd: j.pendingCmd } : j))
        } else {
          if (ts) seenTs.current = ts
          setFeed(j)
        }
      }
    } catch {
      /* a dropped poll is not an error worth showing — the next one recovers */
    }
    const hidden = document.visibilityState !== "visible"
    const rate = hidden ? 20000 : (Date.now() < fastUntil.current ? 800 : 3000)
    timer.current = setTimeout(poll, rate)
  }, [account])

  useEffect(() => { seenTs.current = 0 }, [account])

  useEffect(() => {
    poll()
    const onVis = () => { if (document.visibilityState === "visible") { if (timer.current) clearTimeout(timer.current); poll() } }
    document.addEventListener("visibilitychange", onVis)
    return () => { if (timer.current) clearTimeout(timer.current); document.removeEventListener("visibilitychange", onVis) }
  }, [poll])

  async function exitDashboard() {
    try { await fetch("/api/semi/logout", { method: "POST" }) } catch {}
    router.refresh()
  }

  async function send(cmd: string, lot = 0) {
    const setting = SETTINGS.has(cmd)
    if (!setting && busy) return           // one action in flight is the point
    const at = Date.now()
    setWish({ cmd, lot, at })              // shows the new value at once
    if (!setting) setPending({ cmd, lot, at, phase: "sending" })
    fastUntil.current = at + 12_000
    try {
      const r = await fetch("/api/semi/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, cmd, lot }),
      })
      const j = await r.json()
      if (r.status === 401) setAuthLost(true)
      if (!r.ok) {
        setToast(j.error ?? t.failed)
        setPending(null)
        setWish(w => (w && w.at === at ? null : w))
        return
      }
      if (!j.online) setToast(t.offlineNote)
      setPending(p => (p && p.cmd === cmd ? { ...p, phase: "queued" } : p))
    } catch {
      setToast(t.failed)
      setPending(null)
      setWish(w => (w && w.at === at ? null : w))
    } finally {
      setTimeout(() => setToast(null), 4000)
      if (timer.current) clearTimeout(timer.current)
      poll()
    }
  }

  //  The EA clears the queue when it takes the command — that is the only
  //  honest "it arrived", so the bar closes on it and not on a timer.
  //  The ring: an action is finished the moment the EA takes it off the queue.
  //  Waiting past that for the value to come back added seconds without adding
  //  certainty — the watcher below covers the case where it never arrives.
  //  Kept beside the state it mirrors, so the two can never drift apart.
  waiting.current = (pending?.phase === "queued") || !!feed?.pendingCmd

  useEffect(() => {
    if (!feed || !pending) return
    if (pending.phase === "queued" && !feed.pendingCmd) {
      setPending({ ...pending, phase: "done" })
      const id = setTimeout(() => setPending(null), 900)
      return () => clearTimeout(id)
    }
    //  Same reasoning as the wish watcher below: the spinner may not give up
    //  sooner than the EA can answer.
    const give = Math.max(30_000, (feed.beat ?? 3) * 1000 + 15_000)
    if (pending.phase !== "done" && Date.now() - pending.at > give) setPending(null)
  }, [feed, pending])

  //  The quiet watcher, for every command. It clears itself when the EA
  //  reports the value we asked for, and only speaks when it does not: the
  //  screen goes back to the real value and says so, rather than leaving a
  //  number up that nothing on the VPS agrees with.
  useEffect(() => {
    if (!feed || !wish) return
    const ok = applied(wish, feed.state?.state ?? {}, feed.state?.sides ?? [])
    if (ok === true) { setWish(null); return }
    if (ok === null && !feed.pendingCmd) { setWish(null); return }
    //  Wait out this EA's own rhythm, not a flat ten seconds. An EA on the
    //  idle beat answers in up to two minutes and the queue now holds a mode
    //  or a setting for half an hour, so giving up at ten seconds put the old
    //  value back and cried failure over a command that was still on its way —
    //  the mode "bouncing back" on a press that had in fact been taken.
    const patience = Math.max(10_000, (feed.beat ?? 3) * 1000 + 15_000)
    if (Date.now() - wish.at > patience) {
      setWish(null)
      setToast(t.noAnswer)
      setTimeout(() => setToast(null), 4000)
    }
  }, [feed, wish, t])

  const s = feed?.state ?? null
  const st = s?.state ?? {}
  const m = s?.meters ?? {}
  const money_ = s?.money ?? {}
  const sides = s?.sides ?? []
  //  What the screen shows: the value you asked for while it is still in
  //  flight, the EA's own value the rest of the time.
  const wished = (c: string, real: number) => (wish?.cmd === c ? wish.lot : real)
  const mode = wish?.cmd.startsWith("MODE_")
    ? wish.cmd.slice(5)
    : (st.mode ?? "SEMI").toUpperCase()
  //  No EA on the other end, or no session on this end = nothing may be pressed.
  //  Offline is the important one: a command queued now expires in 60 s, so a
  //  press that looks accepted would quietly do nothing.
  const locked = !feed?.online || authLost
  const lot = wished("SET_LOT", st.firstLot ?? 0.01)
  const grid = wished("SET_GRID", st.gridPips ?? 150)
  const guard = wished("SET_GUARD", st.guardPct ?? 0)
  const notifyOn = wish?.cmd === "SET_NOTIFY" ? wish.lot === 1 : st.notify !== false
  //  The EA already names the trend; showing only the multiplier made the
  //  reader work it out from a sign.
  const trendWord = (m.trend ?? "").toUpperCase() || "—"
  const trendClr = trendWord === "UP" ? "text-ok" : trendWord === "DOWN" ? "text-bad" : "text-fg-4"


  return (
    <div className="mx-auto flex max-w-[520px] flex-col gap-2.5 px-4 py-4 lg:max-w-[1100px]">
      {/* language + tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(["dash", "hist"] as const).map(k => (
            <button key={k} onClick={() => setTab(k)}
              className={`rounded-bk border px-3 py-1.5 text-[12.5px] font-bold ${
                tab === k ? "border-accent-line bg-accent-soft text-accent-ink" : "border-bk-line bg-bk-surface text-bk-muted"}`}>
              {k === "dash" ? t.dash : t.history}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex gap-0.5 rounded-bk border border-bk-line bg-bk-sunken p-0.5">
            {LANGS.map(l => (
              <button key={l} onClick={() => chooseLang(l)}
                className={`rounded-bk px-2.5 py-1 text-[12px] font-bold ${lang === l ? "bg-accent text-white" : "text-bk-muted"}`}>
                {LANG_LABEL[l]}
              </button>
            ))}
          </div>
          {/* Leaves the control panel, not the website: it drops the dashboard
              cookie and lands back on the key form, still signed in with Google. */}
          <button onClick={exitDashboard} title={t.exitNote}
            className="rounded-bk border border-bk-line bg-bk-surface px-2.5 py-1.5 text-[12px] font-bold text-bk-muted">
            {t.signOut}
          </button>
        </div>
      </div>

      {email && <p className="-mt-1 truncate text-[10.5px] text-fg-4">{email}</p>}

      {authLost && (
        <div className="rounded-bk border border-bad bg-bad-soft p-3 text-center">
          <p className="text-[12.5px] font-semibold text-bad">{t.sessionLost}</p>
          <button onClick={() => signIn("google", { callbackUrl: "/semi" })}
            className="mt-2 rounded-bk bg-accent px-4 py-2 text-[12.5px] font-bold text-white">
            {t.signIn}
          </button>
        </div>
      )}

      {!feed && !authLost && <p className="py-10 text-center text-[13px] text-fg-3">{t.waiting}</p>}

      {feed && (
        <div className="grid gap-2.5 lg:grid-cols-3 lg:items-start">
          {/* ── account + money ── */}
          <div className="overflow-hidden rounded-bk border border-bk-line bg-bk-surface">
            <div className="h-[3px] bg-gradient-to-r from-ok to-accent" />
            <div className="p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-extrabold">{feed.owner ?? t.owner}</div>
                  <div className="truncate font-mono text-[10.5px] text-bk-muted">
                    #{feed.account} · {s?.acct?.broker ?? ""}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Spin pending={pending} />
                  <Chip ok={feed.online}>{feed.online ? t.online : t.offline}</Chip>
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold uppercase text-accent-ink">{mode}</span>
                </div>
              </div>
              <div className="mt-1.5 flex items-end justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.13em] text-fg-4">{t.equity}</div>
                  <div className="font-mono text-[22px] font-extrabold leading-tight tabular-nums tracking-tight">{money(money_.equity)}</div>
                </div>
                <div className="text-right">
                  <div className={`font-mono text-[13px] font-bold tabular-nums ${(money_.floating ?? 0) >= 0 ? "text-ok" : "text-bad"}`}>
                    {money(money_.floating)}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-fg-4">{t.floating}</div>
                </div>
              </div>
              <div className="mt-1.5 flex justify-between border-t border-bk-line pt-1.5 text-[11.5px] text-bk-muted">
                <span>{t.balance} <b className="font-mono text-fg">{money(money_.balance, 0)}</b></span>
                <span>{t.free} <b className="font-mono text-fg">{money(money_.freeMargin, 0)}</b></span>
                <span className={`font-mono ${feed.online ? "text-fg-4" : "text-bad"}`}>{feed.ageSec ?? "—"}{t.secAgo}</span>
              </div>
              {s?.acct?.algoOn === false && (
                <p className="mt-2 rounded-bk bg-bad-soft px-2 py-1.5 text-[11px] font-semibold text-bad">{t.algoOff}</p>
              )}
              {st.guardHit && (
                <p className="mt-2 rounded-bk bg-warn-soft px-2 py-1.5 text-[11px] font-semibold text-warn">{t.guardHit}</p>
              )}
            </div>
          </div>

          {tab === "dash" ? (
            <>
              {/* ── meters ── */}
              {/* Collapsed by default: the summary already carries the three
                  numbers that get looked at, and on a phone the open card cost
                  a third of the screen before anything could be pressed. */}
              <details className={`rounded-bk border border-bk-line bg-bk-surface ${
                feed.online ? "" : "opacity-50"}`}>
                <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-fg-4">{t.meters}</span>
                  <span className="ml-auto flex items-baseline gap-2.5 font-mono text-[10.5px] tabular-nums text-bk-muted">
                    <b className={trendClr}>{trendWord}</b>
                    <span>{(m.trendForce ?? 0).toFixed(2)}x</span>
                    <span>ATR {(m.atr ?? 0).toFixed(2)}</span>
                    <span>{(m.spread ?? 0).toFixed(0)}p</span>
                  </span>
                </summary>
                <div className="flex flex-col gap-1.5 px-3 pb-3">
                  <Meter label={t.trend} bipolar frac={m.trendMeter ?? 0}
                    color={(m.trendMeter ?? 0) >= 0 ? "var(--success)" : "var(--danger)"}
                    value={<><b className={trendClr}>{trendWord}</b> {(m.trendForce ?? 0).toFixed(2)}x</>} />
                  <Meter label={t.speed} frac={(m.speed ?? 0) / 30} color="var(--accent)" value={`${(m.speed ?? 0).toFixed(1)} p/s`} />
                  <Meter label={t.atr} frac={(m.atr ?? 0) / 12} color="var(--accent)" value={(m.atr ?? 0).toFixed(2)} />
                  <Meter label={t.spread} frac={(m.spread ?? 0) / 120} color="var(--warn)" value={`${(m.spread ?? 0).toFixed(0)}p`} />
                  <Meter label={t.guard} frac={guard / 100} color="var(--success)" value={`${guard.toFixed(0)}%`} />
                </div>
              </details>

              {/* ── mode → setup → engines → actions ── */}
              <div className="flex min-w-0 flex-col gap-2.5">
                {locked && !authLost && (
                  <p className="rounded-bk border border-bk-line bg-bk-sunken px-3 py-2 text-[11.5px] font-semibold text-warn">
                    {t.offlineLock}
                  </p>
                )}
                {/* A disabled fieldset turns off every control inside it, so a new
                    button added later is locked too without anyone remembering to
                    pass `locked` to it. The dimming is only how that reads on screen. */}
                <fieldset disabled={locked}
                  className={`flex min-w-0 flex-col gap-2.5 ${locked ? "opacity-60" : ""}`}>
                <div className="flex gap-0.5 rounded-bk border border-bk-line bg-bk-sunken p-0.5">
                  {t.modes.map((label, i) => {
                    const want = ["MANUAL", "SEMI", "AUTO"][i]
                    //  The highlighted button is always the mode this screen
                    //  believes in; the ring on it says the EA has not echoed
                    //  that belief back yet. Never two highlights at once.
                    const confirming = wish?.cmd === `MODE_${want}`
                    return (
                      <button key={want} onClick={() => send(`MODE_${want}`)}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-bk py-2 text-[12.5px] font-bold disabled:opacity-40 ${
                          mode === want ? "bg-accent text-white" : "text-bk-muted"}`}>
                        {label}
                        {confirming && (
                          <span className="inline-block h-2.5 w-2.5 animate-spin rounded-full border-2 border-white/70 border-t-transparent" />
                        )}
                      </button>
                    )
                  })}
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-fg-4">{t.setup}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-bk-muted">
                        ×{(st.scale ?? 1).toFixed(2)} · {(st.fullBasketLots ?? 0).toFixed(2)} lot
                      </span>
                      <button disabled={busy} onClick={() => send("RESET")}
                        className="rounded-bk border border-bk-line bg-bk-surface px-2 py-0.5 text-[10.5px] font-bold text-bk-muted disabled:opacity-40">
                        {t.reset}
                      </button>
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <Stepper label={t.firstLot} value={lot}   cmd="SET_LOT"   step={0.01} min={0.01} max={100}
                             dp={2} unit=""  busy={busy} dirty={wish?.cmd === "SET_LOT"} onSend={send} />
                    <Stepper label={t.grid}     value={grid}  cmd="SET_GRID"  step={10}   min={10}   max={5000}
                             dp={0} unit="p" busy={busy} dirty={wish?.cmd === "SET_GRID"} onSend={send} />
                    <Stepper label={t.guard}    value={guard} cmd="SET_GUARD" step={5}    min={0}    max={95}
                             dp={0} unit="%" busy={busy} dirty={wish?.cmd === "SET_GUARD"} onSend={send} />
                  </div>
                  {st.overCap && <p className="mt-1.5 text-[11px] font-semibold text-warn">{t.overCap}</p>}

                  {/* Phone alerts — the same switch as the checkbox on the MT5 panel,
                      so flipping it here flips it there within one heartbeat. */}
                  <label className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-bk border border-bk-line bg-bk-sunken px-2.5 py-2">
                    <input type="checkbox" checked={notifyOn} disabled={busy}
                      onChange={e => send("SET_NOTIFY", e.target.checked ? 1 : 0)}
                      className="h-4 w-4 shrink-0 accent-[var(--accent)]" />
                    <span className="shrink-0 text-[11.5px] font-bold">{t.notifyTitle}</span>
                    <span className={`ml-auto truncate text-[10px] ${
                      notifyOn && st.notifyReady === false ? "text-warn" : "text-bk-muted"}`}>
                      {!notifyOn ? t.notifyOff
                        : st.notifyReady === false ? t.notifyNoId : t.notifyOn}
                    </span>
                  </label>

                  {(st.gateBuy || st.gateSell) && (
                    <div className="mt-1.5 rounded-bk border border-bk-line bg-bk-sunken p-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-[0.13em] text-fg-4">{t.whyIdle}</div>
                      {st.gateBuy && <p className="mt-1 text-[11px] text-warn"><b className="text-ok">BUY</b> — {st.gateBuy}</p>}
                      {st.gateSell && <p className="mt-1 text-[11px] text-warn"><b className="text-bad">SELL</b> — {st.gateSell}</p>}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  {sides.map(d => <SideCard key={d.side} d={d} t={t} busy={busy} onSend={send} />)}
                </div>

                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => send("BUY", lot)}
                    className="flex-1 rounded-bk bg-ok py-3 text-[13.5px] font-extrabold text-white disabled:opacity-40">
                    {t.buy} {lot.toFixed(2)}
                  </button>
                  <button disabled={busy} onClick={() => send("SELL", lot)}
                    className="flex-1 rounded-bk bg-bad py-3 text-[13.5px] font-extrabold text-white disabled:opacity-40">
                    {t.sell} {lot.toFixed(2)}
                  </button>
                </div>
                <button disabled={busy}
                  onClick={() => { if (window.confirm(t.confirmClose)) send("CLOSE_ALL") }}
                  className="rounded-bk border border-bad bg-bad-soft py-2.5 text-[12.5px] font-bold text-bad disabled:opacity-40">
                  {t.closeAll}
                </button>
                </fieldset>
              </div>
            </>
          ) : (
            <>
              {/* ── curve, then what is open, then a short list of rounds ── */}
              <div className="rounded-bk border border-bk-line bg-bk-surface p-3 lg:col-span-2">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-fg-4">{t.curve}</div>
                <EquityChart series={feed.series ?? []} labelEquity={t.equity}
                             labelBalance={t.balance} empty={t.collecting} />
              </div>


              <div className="overflow-hidden rounded-bk border border-bk-line bg-bk-surface">
                <div className="h-[3px] bg-gradient-to-r from-ok to-accent" />
                <div className="p-3">
                  <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.13em] text-fg-4">{t.openPos}</div>
                  {(s?.positions ?? []).length === 0 && <p className="py-2 text-[12px] text-fg-4">{t.nothing}</p>}
                  {(s?.positions ?? []).map(p => (
                    <div key={p.t} className="flex items-center gap-2 border-t border-bk-line py-2 first:border-t-0">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                        p.side === "BUY" ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}>{p.side}</span>
                      <span className="flex-1 font-mono text-[11.5px] tabular-nums">{p.lot.toFixed(2)} @ {p.open.toFixed(2)}</span>
                      <span className={`font-mono text-[11.5px] tabular-nums ${p.pl >= 0 ? "text-ok" : "text-bad"}`}>{money(p.pl)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-bk border border-bk-line bg-bk-surface p-3 lg:col-span-2">
                <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.13em] text-fg-4">{t.rounds}</div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-bk-line text-left text-[9.5px] uppercase tracking-wider text-fg-4">
                        <th className="pb-1.5 font-bold">{t.opened}</th><th />
                        <th className="pb-1.5 font-bold">{t.depth}</th>
                        <th className="pb-1.5 text-right font-bold">{t.result}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feed.rounds.slice(0, 8).map(r => (
                        <tr key={r.id} className="border-b border-bk-line font-mono text-[11.5px] tabular-nums">
                          <td className="py-1.5">{new Date(r.opened * 1000).toLocaleString(undefined, { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</td>
                          <td className={r.side === "BUY" ? "text-ok" : "text-bad"}>{r.side}</td>
                          <td>Lv{r.depth}</td>
                          <td className={`text-right ${r.pl >= 0 ? "text-ok" : "text-bad"}`}>{money(r.pl)}</td>
                        </tr>
                      ))}
                      {feed.rounds.length === 0 && (
                        <tr><td colSpan={4} className="py-3 text-center text-[12px] text-fg-4">{t.nothing}</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed inset-x-4 bottom-5 z-50 mx-auto max-w-[460px] rounded-bk border border-bk-line bg-bk-surface px-4 py-2.5 text-center text-[12.5px] font-semibold shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}
