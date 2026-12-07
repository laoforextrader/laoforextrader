"use client"

import { useState, useEffect } from "react"
import { DICT, pickLang, type Lang } from "@/lib/contest/i18n"

// The heading above the three cards of this round: the broker, and the two
// EAs. It used to be one hardcoded Thai line sitting on a Lao page, because
// the section is rendered on the server and so could not see the language
// the reader picked. This reads the same stored choice every other contest
// component reads, and starts on Lao like they do.
export default function CtaHeading() {
  // After mount only: localStorage does not exist on the server, so reading
  // it during the first render would cost the page its hydration.
  const [lang, setLang] = useState<Lang>("lo")
  useEffect(() => {
    try { setLang(pickLang(localStorage.getItem("semi.lang"))) } catch {}
  }, [])

  return (
    <h2 className="mb-1 text-[16px] font-bold tracking-[-0.01em]">
      {DICT[lang].usedThisRound}
    </h2>
  )
}
