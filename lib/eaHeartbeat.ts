// Watches that the MT5 EAs are still pushing to /api/ea/stats.
//
// The stats route is careful about BAD data: it refuses a payload whose
// capital base went missing rather than overwrite a known one. Nothing
// watched for NO data. When an EA stops reporting — terminal closed, VPS
// rebooted, history not fully downloaded after a re-bootstrap — the site
// just keeps serving the last numbers it had. The page still renders, the
// figures are simply old, and the first person to notice is a visitor
// reading a stale month as if it were this one.
//
// So: one staleness sweep, hung off the daily cron (the Vercel cron
// allowance is already spent on that route), alerting through the same
// Telegram path the news pipeline uses.

import { createClient } from "@sanity/client"
import { sendAdminTelegram, escapeHtml } from "@/lib/alertAdmin"

const STALE_HOURS = Math.max(1, Number(process.env.EA_STALE_HOURS ?? 36) || 36)

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "f8cr9afb",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_TOKEN,
  useCdn: false,
})

export interface EaHeartbeatResult {
  checked: number
  stale: Array<{ eaId: string; hours: number | null }>
  alerted: boolean
}

/**
 * Report which EAs have gone quiet, and tell the admin once per run.
 *
 * Never throws. A watchdog that can take down the pipeline it rides on is
 * worse than no watchdog — the same rule the daily route already applies to
 * its own alarm path.
 */
export async function checkEaHeartbeat(): Promise<EaHeartbeatResult> {
  const empty: EaHeartbeatResult = { checked: 0, stale: [], alerted: false }
  try {
    const docs = await sanity.fetch<Array<{ eaId?: string; lastUpdate?: string }>>(
      `*[_type == "eaStats" && defined(eaId)]{ eaId, lastUpdate }`,
    )
    if (!Array.isArray(docs) || docs.length === 0) return empty

    const now = Date.now()
    const stale: EaHeartbeatResult["stale"] = []

    for (const d of docs) {
      const eaId = (d.eaId || "").trim()
      if (!eaId) continue
      // No lastUpdate at all: a doc created in Studio that the EA has never
      // reached. Worth naming — it reads as "never started", not "stopped".
      if (!d.lastUpdate) {
        stale.push({ eaId, hours: null })
        continue
      }
      const t = Date.parse(d.lastUpdate)
      if (Number.isNaN(t)) {
        stale.push({ eaId, hours: null })
        continue
      }
      const hours = (now - t) / 3_600_000
      if (hours >= STALE_HOURS) {
        stale.push({ eaId, hours: Math.round(hours) })
      }
    }

    if (stale.length === 0) {
      return { checked: docs.length, stale: [], alerted: false }
    }

    // Admin-facing, so Thai — the Lao on this site is for its readers, and
    // the daily-news alarm next door already speaks Thai to the same chat.
    const lines = stale
      .map(s =>
        s.hours === null
          ? `• <b>${escapeHtml(s.eaId)}</b> — ยังไม่เคยส่งเลย`
          : `• <b>${escapeHtml(s.eaId)}</b> — เงียบมา ${s.hours} ชั่วโมง`,
      )
      .join("\n")

    const sent = await sendAdminTelegram(
      `⚠️ <b>EA หยุดส่งสถิติ</b>

${lines}

หน้าเว็บยังโชว์ตัวเลขเก่าอยู่
เช็ค: MT5 เปิดอยู่ไหม · EA ติดอยู่บนชาร์ตไหม · AutoTrading เปิดไหม ·
ประวัติโหลดครบไหม (History → All history) แล้วลบ state file และ re-bootstrap`,
    )

    return { checked: docs.length, stale, alerted: sent !== null }
  } catch (e: any) {
    console.warn("[ea-heartbeat] check failed:", e?.message || e)
    return empty
  }
}
