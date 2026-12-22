"use client"

import { Snowfall } from "./Snowfall"
import { useChristmasSeason } from "./useSeason"

// The one thing app/layout.tsx mounts. Everything seasonal hangs off here,
// so turning the whole lot off next year is deleting one line in the layout
// rather than hunting decorations through the tree.
//
// Snowfall is only mounted when it is the season, so outside December the
// cost of all this is a date comparison in one effect.

export function SeasonalDecor() {
  const christmas = useChristmasSeason()
  if (!christmas) return null
  return <Snowfall />
}

export default SeasonalDecor
