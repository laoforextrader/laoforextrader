"use client"

import { useState } from "react"
import type { AdminEntry, Readiness } from "@/lib/contest/admin"
import {
  CANCEL_REASONS, BLOCK_REASONS, reasonLines, reasonSummary, reasonBullets, type Reason,
} from "@/lib/contest/reasons"

// One contestant in the admin list.
//
// The order of the controls follows the order of the work: look at the
// account with the investor password, approve, then message them.
//
// Three ways out, and they are not the same thing:
//
//   Cancel      — the form was filled in wrong. The entry leaves the round,
//                 the seat, the phone number and the MT5 login are released,
//                 and the person registers again with corrected details. The
//                 WhatsApp message says exactly what to fix.
//   Disqualify  — out of the round, seat spent, no way back in this round.
//   Block       — never again, in any round. Confirmed twice, because it is
//                 the only one of the three aimed at the person rather than
//                 the entry.

type Action = "approve" | "reject" | "cancel" | "block" | "remind" | "code-sent"

//  Same clock as the checklist above: Vientiane, written the same way on
//  the server and in the browser so the two renders agree.
const TZ = "Asia/Bangkok"
const stamp = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: TZ, day: "2-digit", month: "short",
    hour: "2-digit", minute: "2-digit", hour12: false,
  })

/**
 * One step of the trail.
 *
 * Every entry goes through the same three in the same order, but only the
 * last of them used to leave a mark on this screen. A row still waiting for
 * its first message therefore looked exactly like one that had been chased
 * twice, and the only way to tell them apart was to go and read WhatsApp.
 */
function Step({ n, label, at, waiting }: { n: number; label: string; at?: string; waiting: string }) {
  return (
    <span className={`flex items-baseline gap-1 ${at ? "text-ok" : "text-bk-muted"}`}>
      <span className="font-bold">{at ? "✓" : n + "."}</span>
      <span className="font-semibold">{label}</span>
      <span className="text-[11px] opacity-80">{at ? stamp(at) : waiting}</span>
    </span>
  )
}

/**
 * The reason picker that Cancel and Block share.
 *
 * Several at once: an entry filled in carelessly is usually wrong in more
 * than one place, and cancelling someone over the account number only to
 * cancel them again over the server name costs both sides two rounds of
 * messages for one mistake. Every ticked reason becomes a bullet in the
 * message they get.
 */
function ReasonPicker({
  list, picks, toggle, typed, setTyped, preview,
}: {
  list: Reason[]
  picks: string[]
  toggle: (id: string) => void
  typed: string
  setTyped: (v: string) => void
  /** The message's bullets, exactly as they will be sent. */
  preview: string[]
}) {
  return (
    <div className="mt-2 flex flex-col gap-2 rounded-bk border border-bk-line bg-bk-sunken p-2.5">
      <div className="flex flex-wrap gap-1.5">
        {list.map(r => {
          const on = picks.includes(r.id)
          return (
            <button
              key={r.id} type="button" onClick={() => toggle(r.id)}
              aria-pressed={on}
              className={`rounded-bk border px-2 py-1 text-[11.5px] font-semibold ${
                on ? "border-accent bg-accent-soft text-accent-ink" : "border-bk-line text-bk-muted"
              }`}>
              {on ? "✓ " : ""}{r.en}
            </button>
          )
        })}
      </div>
      <input
        value={typed} onChange={e => setTyped(e.target.value)}
        placeholder="รายละเอียดเพิ่ม (ไม่บังคับ) — จะกลายเป็นอีกข้อหนึ่งในข้อความ"
        className="w-full rounded-bk border border-bk-line bg-bk-surface px-2.5 py-2 text-[12.5px] outline-none focus:ring-2 focus:ring-accent"
      />
      {/* Lao is what the contestant reads, so the owner sees the bullets
          themselves rather than the English labels they were picked by. */}
      {preview.length > 0 && (
        <ul className="m-0 flex flex-col gap-0.5 text-[12px] text-bk-muted">
          {preview.map((line, i) => <li key={i}>• {line}</li>)}
        </ul>
      )}
    </div>
  )
}

export default function AdminEntryRow({
  e, waWelcome, waApproved, waCancelled, waBlocked, waRemind, waDash, waWinner, winnerPlace, seatUntil,
  earlyBird, checks, blocked,
}: {
  e: AdminEntry
  /** Code and install link — ready the moment they register. */
  waWelcome: string
  /** Sent once the account has been checked. */
  waApproved: string
  /** Carries `__REASON__` where the chosen reason goes. */
  waCancelled: string
  /** The same, for the message that tells a blocked person why. */
  waBlocked: string
  /** When this cancelled entry's seat goes back into the room. */
  seatUntil?: string
  /** Days to the start, plus what to fix when the EA has never reported. */
  waRemind: string
  /** The dashboard link, the MT5 login and the key. Needs e.dashKey. */
  waDash: string
  /** Set only for a declared winner: the congratulations + bank details ask. */
  waWinner?: string
  winnerPlace?: number
  earlyBird: boolean
  checks: Readiness[]
  /** This person is already on the block list. */
  blocked: boolean
}) {
  const [status, setStatus] = useState(e.status)
  const [busy, setBusy] = useState(false)
  const [showSecret, setShowSecret] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [isBlocked, setIsBlocked] = useState(blocked)
  const [reminded, setReminded] = useState<string | null>(e.remindedAt ?? null)

  /** Which reason panel is open, if any. */
  const [panel, setPanel] = useState<"cancel" | "block" | null>(null)
  const [picks, setPicks] = useState<string[]>([])
  const [typed, setTyped] = useState("")
  /** Stored, sent and shown — one string in all three places. */
  const [sentReason, setSentReason] = useState(e.cancelReason ?? "")
  //  The reason a block was given. Held on the entry as `blocked: <reason>`
  //  so the message can still be sent after the page has been reloaded, or
  //  on a day after the one the block was made.
  const [blockReason, setBlockReason] = useState(
    e.adminNote?.startsWith("blocked: ") ? e.adminNote.slice(9) : "")
  //  Held here as well as on the entry, so the step marker turns green in
  //  the same click that opens WhatsApp rather than on the next reload.
  const [codeSent, setCodeSent] = useState(e.codeSentAt ?? "")

  const list = panel === "block" ? BLOCK_REASONS : CANCEL_REASONS
  const bullets = reasonLines(list, picks, typed)
  const reason = reasonSummary(list, picks, typed)
  const togglePick = (id: string) =>
    setPicks(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]))

  async function send(action: Action, note?: string) {
    setBusy(true); setErr(null)
    try {
      const r = await fetch("/api/contest/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: e._id, action, note }),
      })
      const j = await r.json()
      if (!r.ok) { setErr(j.error ?? "failed"); return false }
      if (j.status) setStatus(j.status)
      if (j.blocked) setIsBlocked(true)
      return true
    } catch {
      setErr("network error")
      return false
    } finally {
      setBusy(false)
    }
  }

  //  Approval is a decision the owner made; `status` is where the entry
  //  stands right now. The EA owns the second one — every beat rewrites it
  //  to "active" — which used to wipe the approval off this screen and bring
  //  the Approve button back on entries already approved (seen 2026-11-21).
  //  The decision lives in approvedAt, which only an approval ever writes.
  const isApproved = !!e.approvedAt || status === "approved"

  const tone =
    isApproved ? "text-ok" :
    status === "disqualified" ? "text-bad" :
    status === "cancelled" ? "text-bk-muted" :
    status === "flagged" || status === "blown" ? "text-warn" : "text-bk-muted"

  //  Approval is gated on the checks the EA can answer, not on memory. The
  //  blocking ones are the owner's own rule: nothing is approved until the
  //  EA has connected and the account is a demo funded correctly.
  const blockers = checks.filter(c => c.blocking && !c.ok)
  const warnings = checks.filter(c => !c.blocking && !c.ok)
  const done = status === "cancelled" || status === "disqualified"
  const seatHeld = !!seatUntil
  //  Closed by default. Twenty rows open at once is four screens of buttons
  //  to scroll past before the list can even be read; what the owner does
  //  first is look down the list, and that needs one line each.
  const [open, setOpen] = useState(false)
  //  The one thing the closed line has to answer: what is this row waiting
  //  for. Same three steps as the strip inside, in the same order.
  const next =
    done ? "" :
    isApproved ? "" :
    !codeSent ? "send the code" :
    !e.lastSeen ? "waiting for their EA" :
    blockers.length ? `${blockers.length} not ready` : "ready to approve"

  return (
    <div className={`rounded-bk border bg-bk-surface p-3 ${
      done ? "border-dashed border-bk-line opacity-70" : "border-bk-line"
    }`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-baseline justify-between gap-2 text-left">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="w-3 text-[11px] text-bk-muted">{open ? "–" : "+"}</span>
          <span className="font-mono text-[11px] text-bk-muted">#{e.entryNo ?? "—"}</span>
          {earlyBird && (
            <span className="rounded-bk border border-gold-line bg-gold-soft px-1.5 py-0.5 text-[10px] font-bold text-gold-ink">
              VPS
            </span>
          )}
          <span className="text-[14px] font-bold">{e.displayName}</span>
          <span className="font-mono text-[12px] text-bk-muted">{e.mtLogin}</span>
          {e.country && <span className="text-[11.5px] text-bk-muted">· {e.country}</span>}
          {/* Three dots for the three steps, so a closed row still says how
              far along it is without being opened. */}
          <span className="font-mono text-[11px] tracking-[0.15em]">
            <span className={codeSent ? "text-ok" : "text-bk-line"}>●</span>
            <span className={e.lastSeen ? "text-ok" : "text-bk-line"}>●</span>
            <span className={isApproved ? "text-ok" : "text-bk-line"}>●</span>
          </span>
          {!open && next && (
            <span className="text-[11.5px] text-bk-muted">· {next}</span>
          )}
        </div>
        {/*  The heartbeat rewrites `status` to "active" on every beat, so an
             entry approved a week ago still reads ACTIVE and looks as though
             the approval was lost. It was not — it is in approvedAt — and
             this is the word that says so. A flag, a blow-up or a block
             still wins, because those are what the owner is scanning for. */}
        <span className={`text-[11.5px] font-bold uppercase ${isBlocked ? "text-bad" : tone}`}>
          {isBlocked ? "blocked" : (isApproved && status === "active" ? "approved" : status)}
        </span>
      </button>

      {open && (<>

      {/* What has already been done to this entry, in the order it happens.
          Read it left to right: send the code, wait for the EA, approve. */}
      <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-bk bg-bk-sunken px-2.5 py-1.5 text-[12px]">
        <Step n={1} label="code sent" at={codeSent} waiting="not sent yet" />
        <Step n={2} label="EA connected" at={e.lastSeen} waiting="waiting" />
        <Step n={3} label="approved" at={e.approvedAt} waiting="not yet" />
      </div>

      <div className="mt-2 grid gap-x-4 gap-y-1 text-[12px] sm:grid-cols-2">
        <span className="text-bk-muted">WhatsApp: <span className="font-mono text-bk-ink">+{e.whatsapp}</span></span>
        <span className="text-bk-muted">Server: <span className="font-mono text-bk-ink">{e.mtServer || "—"}</span></span>
        <span className="text-bk-muted">Email: <span className="text-bk-ink">{e.email || "—"}</span></span>
        <span className="text-bk-muted">Leverage: <span className="font-mono text-bk-ink">{e.leverage ? "1:" + e.leverage : "—"}</span></span>
      </div>

      {/* The checklist, straight from what the EA reported. */}
      <ul className="mt-2 grid gap-x-4 gap-y-0.5 text-[12px] sm:grid-cols-2">
        {checks.map(c => (
          <li key={c.label} className={c.ok ? "text-ok" : c.blocking ? "text-bad" : "text-warn"}>
            {c.ok ? "✓" : c.blocking ? "✗" : "!"} {c.label}
            {c.detail && <span className="text-bk-muted"> · {c.detail}</span>}
          </li>
        ))}
      </ul>

      {!!e.twins?.length && (
        <ul className="mt-2 flex flex-col gap-0.5">
          {e.twins.map(t => (
            <li key={t} className="text-[11.5px] font-semibold text-warn">👥 {t}</li>
          ))}
        </ul>
      )}

      {!!e.flags?.length && (
        <ul className="mt-2 flex flex-col gap-0.5">
          {e.flags.map((f, i) => (
            <li key={i} className="text-[11.5px] text-warn">🚩 {f.kind}: {f.note}</li>
          ))}
        </ul>
      )}

      {status === "cancelled" && sentReason && (
        <p className="mt-2 rounded-bk bg-bk-sunken px-2.5 py-1.5 text-[11.5px] text-bk-muted">
          ↩ ยกเลิก: {sentReason} · สมัครใหม่ด้วยอีเมลและเบอร์เดิมได้
        </p>
      )}

      {/* The seat. Cancelling invites them back, so the seat waits a day
          before anybody else can have it — and the only place that can say
          whether it is still waiting is this line. */}
      {status === "cancelled" && (
        <p className={`mt-1 text-[11.5px] font-semibold ${seatHeld ? "text-warn" : "text-bk-muted"}`}>
          {seatHeld
            ? `ที่นั่งถูกกันไว้ให้เขาถึง ${stamp(seatUntil!)}`
            : "ที่นั่งคืนส่วนกลางแล้ว · คนใหม่สมัครเข้ามาได้"}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button onClick={() => setShowSecret(!showSecret)}
          className="rounded-bk border border-bk-line bg-bk-sunken px-2.5 py-1.5 text-[11.5px] font-semibold">
          {showSecret ? "hide" : "investor password"}
        </button>
        {showSecret && (
          <span className="rounded-bk bg-bk-sunken px-2 py-1 font-mono text-[12px]">
            {e.investor || "—"} <span className="text-bk-muted">· code {e.entryCode || "—"}</span>
            <span className="text-bk-muted"> · key {e.dashKey || "—"}</span>
          </span>
        )}
      </div>

      {/* Step one, always available: the code and the install link. Nothing
          can happen before this goes out, which is why it is not gated on
          approval any more. */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {/* A winner's row leads with the only message that still matters on
            it. Gold for first, so the three are told apart at a glance in a
            list where every other button is grey. */}
        {waWinner && (
          <a href={waWinner} target="_blank" rel="noopener noreferrer"
            className={`rounded-bk border px-3 py-1.5 text-[12px] font-bold ${
              winnerPlace === 1
                ? "border-gold-line bg-gold-soft text-gold-ink"
                : "border-ok-line bg-ok-soft text-ok-ink"
            }`}>
            🏆 WhatsApp: ຍິນດີ ອັນດັບ {winnerPlace} + ຂໍເລກບັນຊີ →
          </a>
        )}
        {/* Opening WhatsApp has to stay inside the owner's own click — a
            popup opened after an await is blocked — so the record is a
            fire-and-forget POST beside it, exactly like the chase below. */}
        <a href={waWelcome} target="_blank" rel="noopener noreferrer"
          onClick={() => { setCodeSent(new Date().toISOString()); void send("code-sent") }}
          className={`rounded-bk border px-3 py-1.5 text-[12px] font-semibold ${
            codeSent ? "border-bk-line bg-bk-sunken text-bk-muted" : "border-accent bg-accent-soft text-accent-ink"
          }`}>
          WhatsApp: {earlyBird ? "code + VPS" : "send code"} →
        </a>
        {codeSent && e.codeSentCount && e.codeSentCount > 1 && (
          <span className="text-[11px] text-bk-muted">sent {e.codeSentCount}×</span>
        )}

        {/* The dashboard. Only offered once the EA has sent its key up, because
            the login needs all three — the Google address, the MT5 number and
            the key — and a message with the third one missing just produces a
            round of questions. Builds before 1.01 never send it. */}
        {e.dashKey ? (
          <a href={waDash} target="_blank" rel="noopener noreferrer"
            className="rounded-bk border border-ok-line bg-ok-soft px-3 py-1.5 text-[12px] font-semibold text-ok-ink">
            WhatsApp: {earlyBird ? "VPS ready + dashboard" : "dashboard + key"} →
          </a>
        ) : (
          <span className="rounded-bk border border-dashed border-bk-line px-3 py-1.5 text-[11.5px] text-bk-muted">
            dashboard key: waiting for the EA (build 1.01+)
          </span>
        )}

        {/* The chase. Opening WhatsApp has to stay inside the click the owner
            made — a popup opened after an await is blocked — so this is an
            anchor, and the "sent" mark is a fire-and-forget POST beside it. */}
        {!done && (
          <a
            href={waRemind} target="_blank" rel="noopener noreferrer"
            onClick={() => { setReminded(new Date().toISOString()); void send("remind") }}
            className={`rounded-bk border px-3 py-1.5 text-[12px] font-semibold ${
              e.lastSeen ? "border-bk-line bg-bk-sunken text-bk-ink" : "border-warn-line bg-warn-soft text-warn-ink"
            }`}>
            {e.lastSeen ? "WhatsApp: countdown →" : "WhatsApp: connect your EA →"}
          </a>
        )}
        {reminded && (
          <span className="text-[11px] text-bk-muted">
            reminded {new Date(reminded).toLocaleDateString()}
            {e.remindCount ? ` · ${e.remindCount}×` : ""}
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {!isApproved && !done && (
          <button
            onClick={() => {
              if (blockers.length && !confirm(
                "Not ready:\n" + blockers.map(b => "· " + b.label + (b.detail ? " (" + b.detail + ")" : "")).join("\n") +
                "\n\nApprove anyway?"
              )) return
              if (!blockers.length && warnings.length && !confirm(
                "Worth a look:\n" + warnings.map(w => "· " + w.label + (w.detail ? " (" + w.detail + ")" : "")).join("\n") +
                "\n\nApprove?"
              )) return
              send("approve")
            }}
            disabled={busy}
            className={`rounded-bk px-3 py-1.5 text-[12px] font-bold text-white disabled:opacity-40 ${
              blockers.length ? "bg-bk-muted" : "bg-accent"
            }`}>
            {blockers.length ? `Approve (${blockers.length} not ready)` : "Approve"}
          </button>
        )}
        {/* Step two: the result. Only once the account has been checked —
            telling someone they are in before looking at their account is
            how a wrongly funded one ends up on the board. */}
        <a
          href={isApproved ? waApproved : undefined}
          target="_blank" rel="noopener noreferrer"
          aria-disabled={!isApproved}
          className={`rounded-bk px-3 py-1.5 text-[12px] font-bold ${
            isApproved
              ? "bg-ok text-white"
              : "pointer-events-none bg-bk-sunken text-bk-muted"
          }`}>
          WhatsApp: result →
        </a>

        {!done && (
          <button
            onClick={() => { setPanel(panel === "cancel" ? null : "cancel"); setPicks([]); setTyped("") }}
            disabled={busy}
            className="rounded-bk border border-bk-line px-3 py-1.5 text-[12px] font-semibold text-bk-ink disabled:opacity-40">
            Cancel entry…
          </button>
        )}
        {!done && (
          <button onClick={() => {
            if (!confirm(`Disqualify ${e.displayName} (#${e.mtLogin})?\n\nThe seat is spent — they cannot register again this round.`)) return
            send("reject")
          }} disabled={busy}
            className="rounded-bk border border-bad-line px-3 py-1.5 text-[12px] font-semibold text-bad disabled:opacity-40">
            Disqualify
          </button>
        )}
        {!isBlocked ? (
          <button
            onClick={() => { setPanel(panel === "block" ? null : "block"); setPicks([]); setTyped("") }}
            disabled={busy}
            className="rounded-bk border border-bad-line bg-bad-soft px-3 py-1.5 text-[12px] font-bold text-bad disabled:opacity-40">
            Block…
          </button>
        ) : (
          <span className="rounded-bk bg-bad-soft px-2.5 py-1.5 text-[11.5px] font-bold text-bad">
            ⛔ blocked — lift it in the block list below
          </span>
        )}
        {err && <span className="text-[11.5px] font-semibold text-bad">{err}</span>}
      </div>

      {panel && (
        <>
          <ReasonPicker list={list} picks={picks} toggle={togglePick} typed={typed} setTyped={setTyped} preview={bullets} />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {panel === "cancel" ? (
              <button
                disabled={busy || bullets.length === 0}
                onClick={async () => {
                  if (await send("cancel", reason)) { setSentReason(reason); setPanel(null) }
                }}
                className="rounded-bk bg-warn px-3 py-1.5 text-[12px] font-bold text-white disabled:opacity-40">
                Cancel this entry
              </button>
            ) : (
              <button
                disabled={busy || bullets.length === 0}
                onClick={async () => {
                  if (!confirm(
                    `Block ${e.displayName} (#${e.mtLogin}) for good?\n\n${reason}\n\n` +
                    "They cannot register for this round or any later one."
                  )) return
                  if (await send("block", reason)) { setBlockReason(reason); setPanel(null) }
                }}
                className="rounded-bk bg-bad px-3 py-1.5 text-[12px] font-bold text-white disabled:opacity-40">
                Block this person for good
              </button>
            )}
            <button onClick={() => setPanel(null)} className="text-[12px] font-semibold text-bk-muted">
              back
            </button>
            {bullets.length === 0 && <span className="text-[11.5px] text-bk-muted">เลือกเหตุผลก่อน (ติ๊กได้หลายข้อ)</span>}
          </div>
        </>
      )}

      {/* Offered after the entry is cancelled, not before: the message tells
          them what to fix, and it must say the same thing as the record. */}
      {status === "cancelled" && sentReason && (
        <div className="mt-2">
          <a
            href={waCancelled.replace(
              "__REASON__",
              // The stored line, split back into the same bullets it was
              // built from, so a reload sends the same message.
              reasonBullets(sentReason).map(encodeURIComponent).join("%0A%E2%80%A2%20"),
            )}
            target="_blank" rel="noopener noreferrer"
            className="inline-block rounded-bk bg-warn px-3 py-1.5 text-[12px] font-bold text-white">
            WhatsApp: tell them what to fix →
          </a>
        </div>
      )}

      {/* The same idea for a block, and the only message that has to work
          after a reload: a block is usually sent, then thought about, then
          explained. The reason comes off the record, so what they read is
          what was written down. */}
      {isBlocked && blockReason && (
        <div className="mt-2">
          <a
            href={waBlocked.replace(
              "__REASON__",
              reasonBullets(blockReason).map(encodeURIComponent).join("%0A%E2%80%A2%20"),
            )}
            target="_blank" rel="noopener noreferrer"
            className="inline-block rounded-bk bg-bad px-3 py-1.5 text-[12px] font-bold text-white">
            WhatsApp: tell them they are blocked →
          </a>
        </div>
      )}
      </>)}
    </div>
  )
}
