// Minimal LINE Messaging API wrapper for broadcast push.
//
// Token comes from process.env.LINE_CHANNEL_ACCESS_TOKEN. If missing,
// the helpers return early so we can preview broadcasts locally without
// hitting LINE.

const BROADCAST_URL = "https://api.line.me/v2/bot/message/broadcast"
const QUOTA_URL = "https://api.line.me/v2/bot/message/quota/consumption"
const QUOTA_LIMIT_URL = "https://api.line.me/v2/bot/message/quota"

// Messages held back from the monthly allowance. The free plan gives 500
// broadcasts a month; running it to zero takes every later broadcast down
// with it, including the ones that matter. Override with LINE_QUOTA_RESERVE.
const QUOTA_RESERVE = Math.max(0, Number(process.env.LINE_QUOTA_RESERVE ?? 20) || 0)

export interface LineMessage {
  type: "text" | "image"
  text?: string
  originalContentUrl?: string
  previewImageUrl?: string
}

export interface LineBroadcastResult {
  ok: boolean
  status: number
  body?: string
}

export function lineConfigured(): boolean {
  return !!process.env.LINE_CHANNEL_ACCESS_TOKEN
}

export async function broadcastLineMessages(messages: LineMessage[]): Promise<LineBroadcastResult> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  if (!token) {
    return { ok: false, status: 0, body: "no LINE_CHANNEL_ACCESS_TOKEN" }
  }
  if (messages.length === 0) {
    return { ok: false, status: 0, body: "no messages" }
  }
  if (messages.length > 5) {
    return { ok: false, status: 0, body: "LINE accepts at most 5 messages per call" }
  }

  // Monthly quota guard. getMonthlyQuotaUsed() existed but nothing called it,
  // so a busy month could silently burn the whole allowance and take every
  // later broadcast with it. The check lives HERE, not in the callers, for the
  // same reason toRealMoney() does: a new call site cannot forget it.
  const guard = await quotaGuard(messages.length)
  if (!guard.ok) {
    return { ok: false, status: 0, body: guard.reason }
  }

  const res = await fetch(BROADCAST_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ messages }),
  })
  const body = await res.text().catch(() => "")
  return { ok: res.ok, status: res.status, body }
}

export async function getMonthlyQuotaUsed(): Promise<number | null> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  if (!token) return null
  try {
    const res = await fetch(QUOTA_URL, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null
    const data = await res.json() as { totalUsage?: number }
    return typeof data.totalUsage === "number" ? data.totalUsage : null
  } catch {
    return null
  }
}

/** The month's broadcast allowance, or null when LINE does not cap this bot. */
export async function getMonthlyQuotaLimit(): Promise<number | null> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  if (!token) return null
  try {
    const res = await fetch(QUOTA_LIMIT_URL, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null
    const data = await res.json() as { type?: string; value?: number }
    // type "none" = unlimited plan; only "limited" carries a number.
    if (data.type !== "limited") return null
    return typeof data.value === "number" ? data.value : null
  } catch {
    return null
  }
}

/**
 * Decide whether `count` more messages fit in this month's allowance.
 *
 * Fails OPEN when LINE will not tell us the numbers: a flaky quota endpoint
 * must not silence a real broadcast. It fails CLOSED only on a number we
 * actually read that says the send would cross the reserve — the one case
 * where sending is what causes the outage.
 */
async function quotaGuard(count: number): Promise<{ ok: true } | { ok: false; reason: string }> {
  const [limit, used] = await Promise.all([getMonthlyQuotaLimit(), getMonthlyQuotaUsed()])

  if (limit === null || used === null) {
    console.warn("[line] quota unknown (limit=%s used=%s) — sending anyway", limit, used)
    return { ok: true }
  }

  const remaining = limit - used
  if (remaining - QUOTA_RESERVE < count) {
    const reason =
      `LINE monthly quota guard: ${used}/${limit} used, ${remaining} left, ` +
      `reserve ${QUOTA_RESERVE}, need ${count} — refusing to send`
    console.error("[line] %s", reason)
    return { ok: false, reason }
  }

  if (remaining - QUOTA_RESERVE < count * 3) {
    console.warn("[line] quota running low: %d of %d left", remaining, limit)
  }
  return { ok: true }
}
