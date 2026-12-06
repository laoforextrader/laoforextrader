import { NextResponse } from "next/server"
import { strategiesFor } from "@/rocket/core/accounts.mjs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// The strategies a customer may pick, with the inputs each one really exposes.
// The list comes from rocket/core/catalog.mjs so that adding a product later
// is one entry there and nothing here.
export async function GET() {
  return NextResponse.json({ strategies: await strategiesFor() })
}
