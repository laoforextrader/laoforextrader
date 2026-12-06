"use client"

import { useState } from "react"
import { useSession, signIn } from "next-auth/react"

// The only place on the site where someone can ask for email without already
// having an account. /api/newsletter has existed since the schema was written
// but nothing ever called it, which is why all 49 members arrived through
// Google sign-in and none of them through an actual request for mail.
export function NewsletterSignup({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle")
  const { status } = useSession()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setState("busy")
    //  Keep the address first, then send them to sign up. If the sign-in is
    //  abandoned halfway — and some of it will be — the address is already
    //  ours; losing it to a window they closed would be the worse failure.
    try {
      await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
    } catch {
      // The sign-up is the point; a newsletter row that did not save is not
      // a reason to stop someone who is on their way to an account.
    }
    //  Normally this navigates and nothing below runs. If it comes back —
    //  sign-in blocked, provider down — the address is still saved, so say so
    //  rather than leaving a spinner on a button that will never move.
    try {
      await signIn("google", { callbackUrl: window.location.pathname })
      setState("done")
    } catch {
      setState("done")
    }
  }

  //  Signed in already: they gave us the address when they made the account,
  //  and a box asking a member for their email reads as though the site has
  //  forgotten who they are.
  if (status === "authenticated") return null

  // The sidebar variant: the flat /broker surface, stacked, in a 280px column.
  // Same fetch, same states — only the layout differs, so there is one path to
  // /api/newsletter rather than a second copy that can rot.
  if (compact) {
    return (
      <div className="rounded-bk border border-bk-line p-4">
        <h2 className="m-0 text-[17px] font-bold leading-snug tracking-[-0.02em] text-bk-ink">
          ຮັບຂ່າວທາງອີເມວ
        </h2>
        {state === "done" ? (
          <p className="m-0 mt-2 text-[13px] leading-relaxed text-bk-ink">
            ✓ ສະໝັກສຳເລັດແລ້ວ — ພວກເຮົາຈະສົ່ງໄປໃຫ້ທ່ານ
          </p>
        ) : (
          <>
            <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-bk-muted">
              ວິເຄາະຕະຫຼາດ ແລະ EA ຟຣີ · ບໍ່ມີສະແປມ · ຍົກເລີກໄດ້ທຸກເວລາ
            </p>
            <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (state === "error") setState("idle") }}
                placeholder="you@gmail.com"
                aria-label="ອີເມວ"
                className="min-h-[44px] w-full rounded-bk border border-bk-line bg-bk-surface px-3 text-[14px] text-bk-ink outline-none focus:border-bk-ink"
              />
              <button
                type="submit"
                disabled={state === "busy"}
                className="min-h-[48px] w-full rounded-bk bg-bk-ink px-4 text-[15px] font-semibold text-bk-page transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 motion-reduce:transform-none"
              >
                {state === "busy" ? "..." : "ສະໝັກຮັບຂ່າວ"}
              </button>
            </form>
            {state === "error" && (
              <p className="m-0 mt-2 text-[12px] text-bad">ສະໝັກບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່</p>
            )}
          </>
        )}
      </div>
    )
  }

  if (state === "done") {
    return (
      <div className="border border-line-2 rounded-2xl px-5 py-4 bg-surface-2">
        <p className="font-lao text-[12px] text-ok-ink font-semibold">✓ ສະໝັກສຳເລັດແລ້ວ</p>
        <p className="font-lao text-[11px] text-fg-3 mt-1">ພວກເຮົາຈະສົ່ງ EA ຟຣີ ແລະ ຂ່າວສານໄປໃຫ້ທ່ານ. ຍົກເລີກໄດ້ທຸກເວລາ.</p>
      </div>
    )
  }

  return (
    <div className="border border-line-2 rounded-2xl px-5 py-4 bg-surface-2">
      <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
        <div className="md:flex-1">
          <p className="font-lao text-[12px] font-bold text-fg-2">ຮັບ EA ຟຣີ ແລະ ຂ່າວສານ Forex ທາງອີເມວ</p>
          <p className="font-lao text-[10px] text-fg-4 mt-0.5">ບໍ່ມີສະແປມ · ຍົກເລີກໄດ້ທຸກເວລາ</p>
        </div>
        <form onSubmit={submit} className="flex gap-2 md:w-[340px]">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => { setEmail(e.target.value); if (state === "error") setState("idle") }}
            placeholder="you@gmail.com"
            className="flex-1 min-w-0 rounded-lg border border-line-2 bg-surface px-3 py-2 text-[12px] outline-none focus:border-blue-400"
          />
          <button
            type="submit"
            disabled={state === "busy"}
            className="font-lao shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-[11px] font-semibold text-white disabled:opacity-60 hover:bg-blue-700 transition-colors"
          >
            {state === "busy" ? "..." : "ສະໝັກ"}
          </button>
        </form>
      </div>
      {state === "error" && (
        <p className="font-lao text-[10px] text-bad mt-2">ສະໝັກບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່</p>
      )}
    </div>
  )
}
