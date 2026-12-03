#!/usr/bin/env node
/**
 * ຄຳຖາມທີ່ພົບເລື້ອຍ ຂອງ Dupoin ແລະ KVB ຍັງຕອບວ່າ "ພວກເຮົາບໍ່ເອົາເລກໃບມາລົງ"
 * ຂະນະທີ່ໜ້າດຽວກັນລົງເລກໃບ FSC ມົຣິຊຽສ ແລະ ASIC ໄວ້ແລ້ວ — ຄຳຕອບນັ້ນບໍ່ຈິງອີກແລ້ວ
 *
 * ນີ້ແມ່ນຂໍ້ຄວາມດຽວທີ່ຜູ້ອ່ານເຫັນ (regulation ບໍ່ໄດ້ຖືກວາດໃນໜ້າລີວິວ)
 * ຈຶ່ງເປັນຈຸດທີ່ຕ້ອງແກ້ ບໍ່ແມ່ນແກ້ເພື່ອຄວາມສະອາດ
 *
 *   node scripts/seed-broker-faq-20261204.mjs           ลองดู
 *   node scripts/seed-broker-faq-20261204.mjs --write   เขียนจริง
 */
import { createClient } from "@sanity/client"
import { readFileSync, existsSync } from "node:fs"
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "") }
const client = createClient({ projectId: "f8cr9afb", dataset: "production", apiVersion: "2025-04-25",
  token: process.env.SANITY_API_TOKEN, useCdn: false })

//  ຄຳຕອບໃໝ່ ຈັບຄູ່ດ້ວຍຄຳຖາມ ບໍ່ແມ່ນດ້ວຍລຳດັບ
const A = {
  "broker-dupoin": {
    "Dupoin ມີໃບອະນຸຍາດບໍ?":
      "ມີ — ເວັບທາງການຂອງ Dupoin ລະບຸສອງໃບ: FSC ມົຣິຊຽສ ເລກ GB26206263 (Investment Dealer) ແລະ ASIC ອົດສະຕຣາລີ AFSL 700319 ໃນນາມ Dupoin International Pty Ltd. " +
      "ສອງໃບນີ້ບໍ່ແມ່ນຜູ້ກຳກັບລະດັບ Top-tier ແລະ ພວກເຮົາຍັງບໍ່ໄດ້ກວດກັບທະບຽນຂອງຜູ້ກຳກັບໂດຍກົງ — ແນະນຳໃຫ້ກວດເລກໃບກັບເວັບຂອງ FSC ແລະ ASIC ເອງກ່ອນຝາກເງິນ.",
    "ຝາກຂັ້ນຕ່ຳເທົ່າໃດ?":
      "10 ໂດລາ · ຜ່ານທະນາຄານລາວເປັນເງິນກີບ ຂັ້ນຕ່ຳ 250,000 ກີບ ແລະ ຖອນຂັ້ນຕ່ຳ 250,000 ກີບ ບໍ່ມີຄ່າທຳນຽມ.",
  },
  "broker-kvb": {
    "KVB ມີໃບອະນຸຍາດບໍ?":
      "ມີ — ເວັບທາງການຂອງ KVB ລະບຸ FSC ມົຣິຊຽສ ເລກ GB26206294 ແລະ ASIC ອົດສະຕຣາລີ AFSL 700308. " +
      "ສອງໃບນີ້ບໍ່ແມ່ນຜູ້ກຳກັບລະດັບ Top-tier ແລະ ພວກເຮົາຍັງບໍ່ໄດ້ກວດກັບທະບຽນຂອງຜູ້ກຳກັບໂດຍກົງ — ແນະນຳໃຫ້ກວດເລກໃບກັບເວັບຂອງ FSC ແລະ ASIC ເອງກ່ອນຝາກເງິນ.",
  },
}

const write = process.argv.includes("--write")
for (const [id, map] of Object.entries(A)) {
  const d = await client.fetch(`*[_id==$i][0]{_id,name,"faq":faq}`, { i: id })
  let touched = 0
  const next = (d.faq || []).map((f) => {
    const want = map[f.q]
    if (!want || f.a === want) return f
    touched++
    console.log(`    ${f.q}`)
    console.log(`      ເກົ່າ: ${(f.a || "").slice(0, 120)}…`)
    console.log(`      ໃໝ່ : ${want.slice(0, 120)}…`)
    return { ...f, a: want }
  })
  const missing = Object.keys(map).filter((q) => !(d.faq || []).some((f) => f.q === q))
  console.log(`${write ? "→" : "·"} ${d.name}: ແກ້ ${touched} ຄຳຕອບ${missing.length ? ` · ບໍ່ພົບຄຳຖາມ: ${missing.join(" | ")}` : ""}`)
  if (touched && write) await client.patch(d._id).set({ faq: next }).commit()
}
console.log(write ? "\nเขียนแล้ว" : "\nลองดูเท่านั้น — เติม --write เมื่อจะเขียนจริง")
