// When the site is allowed to dress up for Christmas.
//
// One source of truth, used by both decorations: the tree beside the logo in
// the navbar and the snowfall over the whole site. The owner asked for it to
// come back by itself every year, so nothing here is pinned to 2026 — the
// window is a month and a day, compared in Vientiane time because that is the
// day the reader is actually having. A UTC comparison would switch the
// decorations on and off seven hours early for everyone in Laos.
//
// To move the window, change these two constants and nothing else.

/** Decorations appear from this day (month is 1-based: 12 = December). */
export const SEASON_START = { month: 12, day: 1 }
/** ...through this day, inclusive. */
export const SEASON_END = { month: 12, day: 31 }

/** Month and day in Vientiane (UTC+7), whatever the server's own clock says. */
export function vientianeMonthDay(now: Date = new Date()): { month: number; day: number } {
  const lao = new Date(now.getTime() + 7 * 60 * 60 * 1000)
  return { month: lao.getUTCMonth() + 1, day: lao.getUTCDate() }
}

/**
 * Is today inside the Christmas window?
 *
 * Written to survive a window that wraps past New Year (say 20 Dec → 5 Jan)
 * even though today's does not, so moving the constants cannot quietly turn
 * the decorations off for the whole year.
 */
export function isChristmasSeason(now: Date = new Date()): boolean {
  const { month, day } = vientianeMonthDay(now)
  const cur = month * 100 + day
  const from = SEASON_START.month * 100 + SEASON_START.day
  const to = SEASON_END.month * 100 + SEASON_END.day
  return from <= to ? cur >= from && cur <= to : cur >= from || cur <= to
}
