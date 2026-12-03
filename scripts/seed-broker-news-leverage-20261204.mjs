#!/usr/bin/env node
/**
 * ຊ່ວງຂ່າວ = ລົດ Leverage ບໍ່ແມ່ນລົດ Spread (ເຈົ້າຂອງແກ້ 4 ທັນວາ 2026)
 *   ລົດ 8 ລາຍ · OEXN ບໍ່ລົດ
 * ພ້ອມກັນນັ້ນ ຄ່າຄອມມິດຊັ່ນຕັດຄຳ "(ບັນຊີ Standard)" ອອກ ເຫຼືອ "ບໍ່ມີ" ເທົ່ານັ້ນ
 * ແລະ ລຶບຫົວຂໍ້ເກົ່າ newsSpreadCut / newsWiden ອອກຈາກທຸກເອກະສານ
 *
 *   node scripts/seed-broker-news-leverage-20261204.mjs           ลองดู
 *   node scripts/seed-broker-news-leverage-20261204.mjs --write   เขียนจริง
 */
import { createClient } from "@sanity/client"
import { readFileSync, existsSync } from "node:fs"
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "") }
const client = createClient({ projectId: "f8cr9afb", dataset: "production", apiVersion: "2025-04-25",
  token: process.env.SANITY_API_TOKEN, useCdn: false })

const NO_CUT = ["oexn"]        //  ລາຍດຽວທີ່ບໍ່ລົດ
const write = process.argv.includes("--write")
const docs = await client.fetch(`*[_type=="broker"]{_id,name,"slug":slug.current,commission,newsSpreadCut}`)
for (const d of docs) {
  const cut = !NO_CUT.includes(d.slug)
  const patch = { newsLeverageCut: cut, commission: "ບໍ່ມີ" }
  console.log(`${write ? "→" : "·"} ${d.name.padEnd(19)} ${cut ? "ລົດ Leverage" : "ບໍ່ລົດ Leverage"} · ຄອມ "${patch.commission}" (ເກົ່າ "${d.commission ?? "-"}")`)
  if (write) await client.patch(d._id).set(patch).unset(["newsSpreadCut", "newsWiden"]).commit()
}
console.log(write ? `\nเขียนแล้ว ${docs.length} ราย` : `\nลองดูเท่านั้น — จะเขียน ${docs.length} ราย`)
