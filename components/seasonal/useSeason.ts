"use client"

import { useEffect, useState } from "react"
import { isChristmasSeason } from "@/lib/seasonal"

/**
 * Is it Christmas, as far as the reader's screen is concerned?
 *
 * Deliberately client-side. Half this site is statically rendered, so a
 * server-side check would be answered once at build time and then frozen:
 * a page built in November would never grow a tree in December, and one
 * built in December would still be wearing it in March. Asking in the
 * browser means the answer is about the day the page is being *read*.
 *
 * Returns false on the first render so the server and the client agree, then
 * flips after mount. The decorations fade in, which covers the swap.
 */
export function useChristmasSeason(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => { setOn(isChristmasSeason()) }, [])
  return on
}
