import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { currentContest, contestBySlug, myEntry, entryCount, registrationOpen } from "@/lib/contest/store"
import { isAdminEmail } from "@/lib/admin/auth"
import RegisterForm from "@/components/contest/RegisterForm"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Register — Demo Trading Contest",
  robots: { index: false, follow: true },   // the round page is what should rank
}

export default async function ContestRegisterPage(
  { searchParams }: { searchParams: Promise<{ slug?: string }> }
) {
  // Google sign-in before anything is typed: the entry is keyed to the
  // account, and finding that out after filling a five-field form is the
  // kind of thing that loses a registration.
  const session = await getServerSession(authOptions)
  const email = session?.user?.email
  if (!email) redirect("/login?callbackUrl=/contest/register")

  //  ?slug= lets the owner read the next round's sign-up page while the
  //  public still sees the round that is running. A round has to be read
  //  before it opens — prizes, rules, the broker's conditions — and the
  //  only way to read it before was to publish it, which opens it.
  //  Admin-only: for anyone else the parameter does not exist.
  const { slug } = await searchParams
  const preview = slug && isAdminEmail(email) ? slug.trim() : ""
  const contest = preview ? await contestBySlug(preview) : await currentContest()
  if (!contest) redirect("/contest")

  const [mine, entries] = await Promise.all([
    myEntry(email, contest._id),
    entryCount(contest._id),
  ])

  return (
    <RegisterForm
      existing={mine ?? null}
      contestTitle={contest.title}
      earlyBirdCount={contest.earlyBirdCount ?? 0}
      entries={entries}
      // Full is as closed as closed, from the form's point of view.
      //  In preview the form is shown open whatever the round's switch says,
      //  because the point is to read the page as a contestant will.
      //  `registrationOpen` also covers a round the owner has reopened for a
      //  latecomer after it started — the board stays live, this form does not.
      open={(registrationOpen(contest) || !!preview) &&
            (!contest.maxEntries || entries < contest.maxEntries)}
      full={!!contest.maxEntries && entries >= contest.maxEntries}
      rules={contest.rules ?? []}
      prizeTerms={contest.prizeTerms ?? []}
      poolNote={contest.poolNote}
      prizes={contest.prizes ?? []}
      broker={contest.broker}
      photo={session?.user?.image ?? ""}
      dates={{ registerOpenAt: contest.registerOpenAt, startAt: contest.startAt,
               endAt: contest.endAt, announceAt: contest.announceAt }}
      seats={contest.maxEntries ?? 0}
      requirements={{
        broker: contest.broker,
        accountType: contest.accountType,
        symbol: contest.symbol,
        startBalance: contest.startBalance,
        currency: contest.currency,
        signupUrl: contest.brokerSignupUrl,
      }}
    />
  )
}
