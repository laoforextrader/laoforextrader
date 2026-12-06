import { redirect } from "next/navigation"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { listAccounts } from "@/rocket/core/accounts.mjs"
import CloudDashboard from "@/rocket/ui/CloudDashboard"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Cloud accounts — TheRocketEA",
  description: "Run TheRocketEA without a VPS: add an MT5 account, pick a strategy, and we run it for you.",
  robots: { index: false, follow: false },
}

// Lives at /cloud inside laoforextrader for now. When this moves to
// therocketea.com, this file is thrown away and the rocket/ folder is copied
// across unchanged - which is why nothing inside rocket/ imports from here.
export default async function CloudPage() {
  const session = await getServerSession(authOptions)
  const email = session?.user?.email
  if (!email) redirect("/login?next=/cloud")

  const accounts = await listAccounts(email)

  return (
    <main className="min-h-screen bg-slate-950">
      <CloudDashboard initialAccounts={accounts} />
    </main>
  )
}
