import { NextResponse } from "next/server"
import { createClient } from "@sanity/client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "f8cr9afb",
  dataset:   process.env.NEXT_PUBLIC_SANITY_DATASET   ?? "production",
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})

//  slug -> _id, for the life of this instance.
//
//  Counting one view was two Sanity requests: look the article up by slug,
//  then increment it. The lookup asks the same question for ever — an
//  article's _id does not change, and there are seventy-odd of them — so the
//  answer is kept. That halves the busiest write path on the site, which
//  matters because these requests are tokened and therefore never served by
//  the CDN: they come out of the small quota, not the large one.
//
//  Deliberately not taking the _id from the client, which would cost nothing
//  at all: the page knows it. This route increments whatever id it is given,
//  so accepting one from the browser would let anyone add a `views` field to
//  any document in the dataset.
const idBySlug: Map<string, string> =
  (globalThis as any).__articleIdBySlug ?? ((globalThis as any).__articleIdBySlug = new Map())

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  if (!slug) return NextResponse.json({ error: "missing slug" }, { status: 400 })

  if (!process.env.SANITY_API_TOKEN) {
    return NextResponse.json({ error: "server not configured" }, { status: 500 })
  }

  try {
    let id = idBySlug.get(slug)
    if (!id) {
      const article = await client.fetch<{ _id: string } | null>(
        `*[_type == "article" && slug.current == $slug][0]{ _id }`,
        { slug }
      )
      if (!article?._id) {
        return NextResponse.json({ error: "not found" }, { status: 404 })
      }
      id = article._id
      idBySlug.set(slug, id)
    }
    try {
      await client
        .patch(id)
        .setIfMissing({ views: 0 })
        .inc({ views: 1 })
        .commit({ visibility: "async" })
    } catch (err) {
      //  The remembered id no longer patches — the article was deleted, or
      //  its slug now belongs to a different document. Forget it so the next
      //  view resolves the slug again instead of failing for ever.
      idBySlug.delete(slug)
      throw err
    }
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "error" }, { status: 500 })
  }
}
