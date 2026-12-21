"use client"

import { useLang } from "@/components/i18n/LangProvider"
import { DICT } from "@/lib/contest/i18n"

// The heading above the three cards of this round: the broker, and the two
// EAs. It used to be one hardcoded Thai line sitting on a Lao page, because
// the section is rendered on the server and so could not see the language
// the reader picked. This reads the same stored choice every other contest
// component reads, and starts on Lao like they do.
export default function CtaHeading() {
  //  One language for the whole site, held by LangProvider. This screen used
  //  to keep its own copy in localStorage, which is why pressing the flag in
  //  the Navbar left it in the old language until the page was reloaded.
  const { lang } = useLang()

  return (
    <h2 className="mb-1 text-[16px] font-bold tracking-[-0.01em]">
      {DICT[lang].usedThisRound}
    </h2>
  )
}
