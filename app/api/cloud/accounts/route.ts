import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { addAccount, listAccounts } from "@/rocket/core/accounts.mjs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// This route is the only place a customer's MT5 password is ever in the clear,
// and only for the length of one request: addAccount() seals it before it
// reaches storage. Nothing here logs the body.

export async function GET() {
  const session = await getServerSession(authOptions)
  const email = session?.user?.email
  if (!email) return NextResponse.json({ error: "sign in first" }, { status: 401 })

  return NextResponse.json({ accounts: await listAccounts(email) })
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  const email = session?.user?.email
  if (!email) return NextResponse.json({ error: "sign in first" }, { status: 401 })

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 })
  }

  const result = await addAccount({
    email,
    name: session?.user?.name ?? null,
    label: body.label,
    login: body.login,
    password: body.password,
    server: body.server,
    broker: body.broker,
    strategyId: body.strategyId,
    symbol: body.symbol,
    inputs: body.inputs,
  })

  if (!result.ok) {
    // 409 for "this already exists", 400 for "what you sent is wrong".
    const conflict = result.error === "account_already_registered" || result.error === "strategy_already_chosen"
    return NextResponse.json(
      { error: result.error, detail: result.detail },
      { status: conflict ? 409 : 400 }
    )
  }

  return NextResponse.json({ account: result.account }, { status: 201 })
}
