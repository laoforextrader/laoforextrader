import { redirect } from "next/navigation"
import { getServerSession } from "next-auth"
import Link from "next/link"
import type { Metadata } from "next"
import { authOptions } from "@/lib/auth"
import { isAdminEmail } from "@/lib/admin/auth"
import {
  currentContest, contestBySlug, leaderboard, entryCount, allContests,
  declaredWinners, showsResults, rankBoard,
} from "@/lib/contest/store"
import ContestHome from "@/components/contest/ContestHome"

export const dynamic = "force-dynamic"
export const revalidate = 0

export const metadata: Metadata = {
  title: "Results preview — Admin",
  robots: { index: false, follow: false },
}

// The results page, exactly as the public will see it, before anyone does.
//
// The owner asked for this in so many words: the page replaces the live one
// the moment a round is published, and that is not a thing to find out about
// afterwards. Nothing here writes: ticking the switch is still done in the
// Studio, by hand, after this page has been looked at.
//
// When the winners list is still empty it stands in the board's own top
// three so the layout can be judged — and says loudly that this is a guess,
// because the board is exactly what cannot be trusted at the end of a round.
export default async function ResultsPreviewPage(
  { searchParams }: { searchParams: Promise<{ slug?: string; w?: string; stale?: string }> }
) {
  //  Open on a developer's own machine so the page can be looked at without
  //  a Google round-trip; on the deployed site it is admin-only as ever.
  //  NODE_ENV is "production" in every Vercel build, preview ones included.
  const local = process.env.NODE_ENV !== "production"
  const session = local ? null : await getServerSession(authOptions)
  if (!local && !isAdminEmail(session?.user?.email)) redirect("/")

  const { slug, w, stale } = await searchParams
  const contest = slug ? await contestBySlug(slug) : await currentContest()
  if (!contest) {
    return <div className="mx-auto max-w-[640px] px-4 py-16 text-center text-[13px] text-bk-muted">No round found.</div>
  }

  const [board, entries, archive] = await Promise.all([
    leaderboard(contest._id),
    entryCount(contest._id),
    allContests(),
  ])

  //  ?stale=<hours> — judge this board as if the round had that silence limit,
  //  for the preview only. Nothing is written and the round keeps its own
  //  setting; it is here so the owner can see what a board full of rows
  //  nobody has heard from actually looks like before a round depends on it.
  const staleHours = Number(stale)
  const rows = Number.isFinite(staleHours) && staleHours > 0
    ? rankBoard(board, {
        ddLimitPct: contest.ddLimitPct,
        minTradeDays: contest.minTradeDays,
        minTrades: contest.minTrades,
        staleHours,
        startAt: contest.startAt,
        endAt: contest.endAt,
      })
    : board

  //  ?w=<login>,<login>,<login> — try a line-up before committing it in the
  //  Studio. A dash leaves that place empty, which is how round 1 ends: two
  //  winners and a bronze nobody earned. Preview only; it writes nothing.
  const tryout = (w ?? "")
    .split(",")
    .map(x => x.trim())
    .filter((_, i) => i < 3)
  const fromTryout = tryout.length
    ? tryout.flatMap((login, i) => {
        if (!login || login === "-") return []
        const r = rows.find(x => x.mtLogin === login)
        return r ? [{
          place: i + 1, displayName: r.displayName, mtLogin: r.mtLogin,
          country: r.country, avatar: r.avatar, profit: r.profit,
        }] : []
      })
    : null

  const declared = declaredWinners(contest)
  const guessing = !fromTryout && declared.length === 0
  //  Only entries still in the running, and only those actually in profit:
  //  a stand-in podium that crowns the smallest loss would teach the eye the
  //  wrong thing about what this page is for.
  const stand = rows
    .filter(r => r.ok !== false && (r.profit ?? 0) > 0)
    .slice(0, 3)
    .map((r, i) => ({
      place: i + 1,
      displayName: r.displayName,
      mtLogin: r.mtLogin,
      country: r.country,
      avatar: r.avatar,
      profit: r.profit,
    }))
  const winners = fromTryout ?? (guessing ? stand : declared)

  return (
    <>
      <div className="sticky top-0 z-30 border-b border-warn-line bg-warn-soft px-4 py-2.5 text-[12px] text-warn-ink">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-3 gap-y-1.5">
          <b className="font-bold">ຕົວຢ່າງ · ຍັງບໍ່ໄດ້ປະກາດ</b>
          <span className="opacity-90">
            {contest.title} · {showsResults(contest)
              ? "ປະກາດແລ້ວ — ສາທາລະນະເຫັນໜ້ານີ້ຢູ່"
              : "ສາທາລະນະຍັງເຫັນໜ້າເກົ່າ"}
          </span>
          {fromTryout && (
            <span className="rounded-bk border border-warn-line px-2 py-0.5 font-semibold">
              ລອງຈັດອັນດັບຈາກ URL — ຍັງບໍ່ໄດ້ບັນທຶກໃສ່ Studio
            </span>
          )}
          {Number.isFinite(staleHours) && staleHours > 0 && (
            <span className="rounded-bk border border-warn-line px-2 py-0.5 font-semibold">
              ລອງເກນ &quot;ບໍ່ອັບເດດເກີນ {staleHours} ຊົ່ວໂມງ&quot; — ຕົວຢ່າງເທົ່ານັ້ນ ຍັງບໍ່ໄດ້ຕັ້ງໃສ່ຮອບ
            </span>
          )}
          {guessing && (
            <span className="rounded-bk border border-warn-line px-2 py-0.5 font-semibold">
              ຜູ້ຊະນະຍັງບໍ່ໄດ້ຕື່ມ — ນີ້ແມ່ນ 3 ອັນດັບຈາກກະດານ (ຕົວເລກຂອງ EA ເຊື່ອບໍ່ໄດ້ຕອນຈົບຮອບ)
            </span>
          )}
          <Link href="/admin/contest" className="ml-auto font-semibold underline">
            ← Admin
          </Link>
        </div>
      </div>
      <ContestHome
        contest={contest}
        rows={rows}
        entries={entries}
        archive={archive.map(a => ({ slug: a.slug, title: a.title, status: a.status }))}
        myCode={null}
        winners={winners}
      />
    </>
  )
}
