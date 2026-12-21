"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useLang } from "@/components/i18n/LangProvider"
import { DICT } from "@/lib/semi/i18n"

// The only screen where the dashboard key is typed. After this the EA proves
// itself with a signature and the key never travels again.
export default function LinkAccount() {
  //  One language for the whole site, held by LangProvider. This screen used
  //  to keep its own copy in localStorage, which is why pressing the flag in
  //  the Navbar left it in the old language until the page was reloaded.
  const { lang } = useLang()
  const [account, setAccount] = useState("")
  const [key, setKey] = useState("")
  //  Default on: this is the owner's own phone in almost every case, and the
  //  alternative is retyping the key off the MT5 panel every single visit.
  const [remember, setRemember] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const router = useRouter()
  const t = DICT[lang]

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setErr(null)
    try {
      const r = await fetch("/api/semi/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, key, remember }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setErr(j.error ?? "failed"); return }
      //  A full navigation rather than router.refresh(): the session cookie
      //  was set on this very response, and a hard load is the one thing
      //  guaranteed to send it back. ?linked=1 lets the page tell the
      //  difference between "not linked yet" and "linked, cookie missing".
      window.location.href = "/semi?linked=1"
    } catch {
      setErr("network error")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-[440px] flex-col gap-3 px-4 py-8">
      <form onSubmit={submit} className="overflow-hidden rounded-bk border border-bk-line bg-bk-surface">
        <div className="h-[3px] bg-gradient-to-r from-ok to-accent" />
        <div className="flex flex-col gap-3 p-4">
          <h1 className="text-[17px] font-extrabold tracking-tight">{t.link}</h1>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] text-bk-muted">{t.acctNo}</span>
            <input value={account} onChange={e => setAccount(e.target.value)} inputMode="numeric"
              placeholder="58036019" autoComplete="off"
              className="w-full rounded-bk border border-bk-line bg-bk-surface px-3 py-2.5 font-mono text-[15px] outline-none focus:ring-2 focus:ring-accent" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] text-bk-muted">{t.key}</span>
            <input value={key} onChange={e => setKey(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX-XXXX-XXXX" autoComplete="off" spellCheck={false}
              className="w-full rounded-bk border border-bk-line bg-bk-surface px-3 py-2.5 font-mono text-[15px] outline-none focus:ring-2 focus:ring-accent" />
          </label>

          <p className="text-[11.5px] leading-relaxed text-bk-muted">{t.keyHelp}</p>

          <label className="flex cursor-pointer items-center gap-2 rounded-bk border border-bk-line bg-bk-sunken px-3 py-2.5">
            <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[var(--accent)]" />
            <span className="text-[12px] font-semibold">{t.remember}</span>
          </label>
          {err && <p className="rounded-bk bg-bad-soft px-3 py-2 text-[12px] font-semibold text-bad">{err}</p>}

          <button type="submit" disabled={busy || !account || !key}
            className="rounded-bk bg-accent py-3 text-[13px] font-bold text-white disabled:opacity-40">
            {t.connect}
          </button>
        </div>
      </form>
    </div>
  )
}
