import { NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { getCache } from "@vercel/functions"
import { pickLang } from "@/lib/i18n/lang"

//  Translate the Lao that is already on the page.
//
//  The menus and forms come from lib/i18n/dict.ts, written by hand. Articles,
//  lessons, broker reviews and every heading inside a page do not — there
//  are thousands of them, they change weekly, and a dictionary would mean a
//  code change per article. So the page sends the Lao it is showing and gets
//  Thai or English back.
//
//  Four things keep this from being expensive, in the order they are tried:
//
//    · only strings containing Lao letters are ever sent (the caller filters)
//    · this instance's own memory, which is free and instant
//    · the Vercel Runtime Cache, shared by every instance in the region and
//      by every reader — see the note below, it is the whole point
//    · Haiku, at temperature 0, in batches — one call per forty strings
//
//  Why the shared cache matters. Until it existed, a translation was cached
//  in the reader's own localStorage and in whichever warm instance happened
//  to answer. A hundred readers opening the same article therefore paid for
//  the same hundred translations, and each of them waited two to five
//  seconds for Haiku to finish. Now the first reader anywhere pays, and
//  everyone after them is served from the cache in one round trip. The cost
//  of a page stops scaling with the number of people who read it.
//
//  Translation of a UI is not prose translation: the answer has to be the
//  same length and shape as what it replaces, or a button stops fitting. The
//  prompt says so, and says to leave trading terms in English, which is what
//  MT5 and every broker statement call them anyway.

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const MODEL = "claude-haiku-4-5-20251001"
const MAX_TEXTS = 60
const MAX_CHARS = 9000

//  Bumped when SYSTEM changes. It is part of every cache key, so editing the
//  prompt re-translates instead of serving answers the old prompt produced.
const PROMPT_V = "v1"

//  Thirty days. A Lao sentence does not change its Thai meaning, so the only
//  reason to expire at all is to let a correction eventually win.
const TTL_SECONDS = 60 * 60 * 24 * 30

//  Shared across instances, regions excepted, and it survives a deploy.
//  The namespace matters: on a Hobby team the Runtime Cache is shared by
//  every project on the account, so an un-namespaced key is a collision
//  waiting for the next project.
const shared = getCache({ namespace: "lft-tx" })

function sharedKey(lang: string, text: string) {
  return `${PROMPT_V}:${lang}:${text}`
}

//  Every shared-cache call is wrapped: the cache is a speed-up, never a
//  dependency. A timeout or an outage has to degrade to "ask Haiku", which
//  is exactly what the site did before the cache existed.
async function sharedGet(lang: string, text: string): Promise<string | undefined> {
  try {
    const v = await shared.get(sharedKey(lang, text))
    return typeof v === "string" ? v : undefined
  } catch { return undefined }
}

async function sharedSet(lang: string, text: string, value: string) {
  try {
    //  `name` is for Vercel's observability and defaults to the raw key —
    //  which here is a paragraph of an article. Send a short label instead.
    await shared.set(sharedKey(lang, text), value, { ttl: TTL_SECONDS, tags: ["tx", `tx:${lang}`], name: `tx:${lang}` })
  } catch {}
}

//  Warm instances answer most requests from here, without leaving the
//  process. Bounded so a long-running instance cannot grow without limit.
const CACHE = new Map<string, string>()
const CACHE_MAX = 8000

function cacheGet(k: string) { return CACHE.get(k) }
function cacheSet(k: string, v: string) {
  if (CACHE.size >= CACHE_MAX) {
    //  Oldest first — Map keeps insertion order.
    const first = CACHE.keys().next().value
    if (first !== undefined) CACHE.delete(first)
  }
  CACHE.set(k, v)
}

const SYSTEM = `You translate user-interface and article text for a Lao Forex education site.

Rules:
- The source is Lao. Translate into the target language only.
- Keep the same register and roughly the same length. This text sits in buttons, headings and cards; a translation twice as long breaks the layout.
- Leave trading and platform terms in English exactly as they appear: Forex, lot, pip, spread, equity, drawdown, Stop Loss, Take Profit, EA, Expert Advisor, grid, backtest, MT4, MT5, MetaTrader, VPS, broker names, product names (TheRocket, SGrid, MegiHedge, MegiSemi, HostGrid, LaoForexTrader, LFT).
- Keep every number, percentage, currency amount, date and URL exactly as given.
- Do not add, explain, soften or omit anything. No quotation marks around the result.
- If a string is already in the target language or has nothing to translate, return it unchanged.

You are given a JSON array of strings. Reply with a JSON array of the same length, in the same order, and nothing else.`

const LANG_NAME: Record<string, string> = { th: "Thai", en: "English", lo: "Lao" }

export async function POST(req: Request) {
  let body: { lang?: string; texts?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: "bad-request" }, { status: 400 })
  }

  const lang = pickLang(body.lang)
  const texts = Array.isArray(body.texts) ? body.texts.map(t => String(t ?? "")) : []
  if (lang === "lo" || !texts.length) return NextResponse.json({ ok: true, out: texts })
  if (texts.length > MAX_TEXTS)
    return NextResponse.json({ ok: false, error: "too-many" }, { status: 400 })
  if (texts.reduce((n, t) => n + t.length, 0) > MAX_CHARS)
    return NextResponse.json({ ok: false, error: "too-long" }, { status: 400 })

  //  Answer what this instance already knows, and ask only about the rest.
  const out: string[] = new Array(texts.length)
  let askIdx: number[] = []
  let ask: string[] = []
  texts.forEach((t, i) => {
    const hit = cacheGet(`${lang}\u0000${t}`)
    if (hit !== undefined) out[i] = hit
    else { askIdx.push(i); ask.push(t) }
  })

  //  Then ask the shared cache about the remainder, all at once. These are
  //  separate HTTP calls to the cache, so they must not be made one after
  //  another: in parallel the whole batch costs one round trip.
  if (ask.length) {
    const found = await Promise.all(ask.map(t => sharedGet(lang, t)))
    const stillIdx: number[] = []
    const still: string[] = []
    found.forEach((hit, n) => {
      if (hit !== undefined) {
        out[askIdx[n]] = hit
        //  Keep it locally too, so the next request on this instance is free.
        cacheSet(`${lang}\u0000${ask[n]}`, hit)
      } else {
        stillIdx.push(askIdx[n])
        still.push(ask[n])
      }
    })
    askIdx = stillIdx
    ask = still
  }

  if (!ask.length) return NextResponse.json({ ok: true, out, cached: true })

  const apiKey = process.env.ANTHROPIC_API_KEY
  //  No key is not an error the reader should see: the page simply stays in
  //  Lao, which is the language it was written in.
  if (!apiKey) {
    askIdx.forEach((i, n) => { out[i] = ask[n] })
    return NextResponse.json({ ok: true, out, translated: false })
  }

  try {
    const client = new Anthropic({ apiKey })
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 4000,
      temperature: 0,
      system: SYSTEM,
      messages: [{
        role: "user",
        content: `Target language: ${LANG_NAME[lang]}\n\n${JSON.stringify(ask)}`,
      }],
    })

    const raw = res.content
      .map(c => (c.type === "text" ? c.text : ""))
      .join("")
      .trim()
    //  The model occasionally wraps the array in a fenced block; take the
    //  array itself rather than failing the whole page over a backtick.
    const start = raw.indexOf("[")
    const end = raw.lastIndexOf("]")
    const parsed = start >= 0 && end > start ? JSON.parse(raw.slice(start, end + 1)) : null

    if (!Array.isArray(parsed) || parsed.length !== ask.length) {
      askIdx.forEach((i, n) => { out[i] = ask[n] })
      return NextResponse.json({ ok: true, out, translated: false })
    }

    const writes: Promise<void>[] = []
    askIdx.forEach((i, n) => {
      const v = typeof parsed[n] === "string" && parsed[n].trim() ? String(parsed[n]) : ask[n]
      out[i] = v
      cacheSet(`${lang}\u0000${ask[n]}`, v)
      writes.push(sharedSet(lang, ask[n], v))
    })
    //  Awaited, not fired and forgotten: a serverless instance can be frozen
    //  the moment the response is sent, and a write that never left would
    //  make the next reader pay for this translation all over again.
    await Promise.all(writes)

    return NextResponse.json({ ok: true, out, translated: true })
  } catch {
    askIdx.forEach((i, n) => { out[i] = ask[n] })
    return NextResponse.json({ ok: true, out, translated: false })
  }
}
