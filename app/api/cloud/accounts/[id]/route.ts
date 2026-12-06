import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { updateInputs, listAccounts } from "@/rocket/core/accounts.mjs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function PATCH(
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

  const result = await updateInputs({ email, accountId: id, inputs: body.inputs })
  if (!result.ok) {
    const status = result.error === "account_not_found" ? 404 : 400
    return NextResponse.json({ error: result.error, detail: result.detail }, { status })
  }
  return NextResponse.json({ account: result.account })
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  const email = session?.user?.email
  if (!email) return NextResponse.json({ error: "sign in first" }, { status: 401 })

  const { id } = await params
  // listAccounts already scopes to the signed-in customer, so finding it here
  // is the same ownership check without a second code path to get wrong.
  const mine = await listAccounts(email)
  const account = mine.find((a: any) => a.id === id)
  if (!account) return NextResponse.json({ error: "account_not_found" }, { status: 404 })
  return NextResponse.json({ account })
}
