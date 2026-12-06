import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { sendCommand } from "@/rocket/core/accounts.mjs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Queue a command for a running EA.
//
// This route only writes to the queue; the control plane delivers it on its
// next pass and marks it acked. That is what lets the dashboard answer in
// milliseconds while delivery takes a round trip to a broker - and it is why
// pressing twice cannot produce two baskets: the queue is the only place a
// command exists, and the control plane claims each one exactly once.
//
// A command the backend cannot deliver is refused here with the reason,
// rather than accepted and silently dropped.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  const email = session?.user?.email
  if (!email) return NextResponse.json({ error: "sign in first" }, { status: 401 })

  const { id } = await params

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 })
  }

  const cmd = String(body.cmd ?? "").trim().toUpperCase()
  const value = body.value === undefined ? undefined : Number(body.value)

  const result = await sendCommand({ email, accountId: id, cmd, value })
  if (!result.ok) {
    const status =
      result.error === "account_not_found" ? 404 :
      result.error === "not_running" ? 409 :
      result.error === "command_not_supported" ? 501 :
      400
    return NextResponse.json({ error: result.error, detail: result.detail }, { status })
  }

  return NextResponse.json({ command: result.command }, { status: 202 })
}
