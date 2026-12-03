#!/usr/bin/env node
/**
 * ຄ່າທຳນຽມຂອງແຕ່ລະຊ່ອງທາງ — ເຈົ້າຂອງຢືນຢັນ 4 ທັນວາ 2026
 *
 *   ທະນາຄານລາວ (ກີບ ແລະ USD)  ບໍ່ມີຄ່າທຳນຽມ
 *   Crypto (USDT)              ອາຈມີຄ່າທຳນຽມ ຂຶ້ນກັບເຄືອຂ່າຍ
 *   ບັດ Visa / Mastercard      ຍັງບໍ່ໄດ້ຢືນຢັນ — ປະໄວ້ຫວ່າງ ບໍ່ເດົາ
 *
 *   node scripts/seed-broker-fees-20261204.mjs           ลองดูก่อน
 *   node scripts/seed-broker-fees-20261204.mjs --write   เขียนจริง
 */
import { createClient } from "@sanity/client"
import { readFileSync, existsSync } from "node:fs"
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "") }
const client = createClient({ projectId: "f8cr9afb", dataset: "production", apiVersion: "2025-04-25",
  token: process.env.SANITY_API_TOKEN, useCdn: false })

const NO_FEE = "ບໍ່ມີ"
const MAYBE = "ອາຈມີຄ່າທຳນຽມ ຂຶ້ນກັບເຄືອຂ່າຍ"

//  ຕັດສິນຈາກຊື່ຊ່ອງທາງ ບໍ່ແມ່ນຈາກລຳດັບ — ລຳດັບຕ່າງກັນແຕ່ລະໂບຣກ
function feeFor(name = "") {
  if (/ທະນາຄານລາວ|Lao bank/i.test(name)) return NO_FEE
  if (/crypto|usdt|usdc/i.test(name)) return MAYBE
  return null   //  ບັດ ແລະ ອື່ນ ໆ — ຍັງບໍ່ຢືນຢັນ
}

const write = process.argv.includes("--write")
const docs = await client.fetch(`*[_type=="broker"]{_id,name,depositMethods}`)
let n = 0
for (const d of docs) {
  const ms = d.depositMethods || []
  if (!ms.length) { console.log(`· ${d.name}: ບໍ່ມີຊ່ອງທາງ`); continue }
  let touched = 0
  const next = ms.map((m) => {
    const want = feeFor(m.name)
    if (want === null || m.fee === want) return m
    touched++
    return { ...m, fee: want }
  })
  console.log(`${write ? "→" : "·"} ${d.name.padEnd(19)} ${touched} ຊ່ອງທາງ`)
  for (const m of next) console.log(`      ${(m.name || "").padEnd(30)} ${m.fee ?? "(ປະຫວ່າງ)"}`)
  if (touched) { n++; if (write) await client.patch(d._id).set({ depositMethods: next }).commit() }
}
console.log(write ? `\nเขียนแล้ว ${n} ราย` : `\nลองดูเท่านั้น — จะเขียน ${n} ราย`)
