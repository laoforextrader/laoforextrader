#!/usr/bin/env node
/**
 * ຂໍ້ມູນໂບຣກເກີ ຮອບ 4 ທັນວາ 2026 — ຄ່າທີ່ເຈົ້າຂອງກຣອກກັບ + ຄ່າທີ່ຫາຈາກເວັບທາງການ
 *
 *   node scripts/seed-broker-fields-20261204.mjs           ลองดูก่อน ไม่เขียนอะไร
 *   node scripts/seed-broker-fields-20261204.mjs --write   เขียนจริง
 *
 * สองหน่วยที่ต้องรู้ก่อนอ่านตัวเลข
 *   EURUSD  เจ้าของกรอกมาเป็น point (0.1 pip) -> หาร 10 แล้วค่อยลง
 *           ยืนยันจาก OEXN 16 = 1.6 และ Dupoin 12 = 1.2 ที่ตรงกับค่าเดิมในระบบ
 *   XAUUSD  เป็น point อยู่แล้ว ลงตรง ๆ  (เราวัด InterStellar เองได้ 32 point ตรงกับที่กรอก)
 *
 * สิ่งที่สคริปต์นี้ "ไม่" เขียน
 *   bestFor · notFor · verdict · faq · description  -> เป็นข้อความลาวที่เจ้าของยังจะแก้คำ
 *   รอรอบสองหลังเจ้าของตรวจข้อความใน BROKER-FILL-IN.txt
 */
import { createClient } from "@sanity/client"
import { readFileSync, existsSync } from "node:fs"

if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "")
  }
}
const token = process.env.SANITY_API_TOKEN
if (!token) { console.error("ไม่มี SANITY_API_TOKEN ใน .env.local"); process.exit(1) }

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "f8cr9afb",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2025-04-25", token, useCdn: false,
})

const COMMISSION = "ບໍ່ມີ (ບັນຊີ Standard)"
const L = (regulator, country, licenseNo, entity = "", isRepresentative = false) => ({
  _type: "object",
  _key: `${regulator}-${country || "x"}-${(licenseNo || "").slice(-6)}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  regulator, ...(country ? { country } : {}), licenseNo, entity, isRepresentative,
})

//  set      = ค่าที่เขียนทับ
//  unset    = ช่องที่ล้างออก
//  licSet   = แทนใบอนุญาตทั้งชุด
//  licAdd   = เพิ่มใบที่ยังไม่มี (เทียบด้วยเลขใบ)
const DATA = {
  "xm-global": {
    set: { spreadFrom: 1.6, spreadGoldPoint: 55, newsSpreadCut: true, swapFree: false,
           commission: COMMISSION, minDepositUsd: 31,
           laoMinDeposit: "670,000 ກີບ · ປະມານ 31 USD", laoMinWithdraw: "670,000 ກີບ", laoFee: "ບໍ່ມີ",
           //  ເຈົ້າຂອງເລືອກເບີດຽວ 4 ທັນວາ — ເອົາເບີເບລີສ ເພາະລູກຄ້າລາວຢູ່ກັບ XM Global Ltd
           phone: "+501 2236696", email: "support@xm.com" },
  },
  "markets4you": {
    set: { spreadFrom: 0.9, spreadGoldPoint: 23, newsSpreadCut: true, swapFree: false,
           commission: COMMISSION, minDepositUsd: 20,
           laoMinDeposit: "350,000 ກີບ · ປະມານ 20 USD", laoMinWithdraw: "350,000 ກີບ · ປະມານ 20 USD",
           laoFee: "ບໍ່ມີ", phone: "+44 330 027 1824", email: "support@markets4you.com",
           registeredCity: "Road Town, Tortola", registeredIn: "vg" },
  },
  "exness": {
    set: { spreadFrom: 0.8, spreadGoldPoint: 20, newsSpreadCut: true, swapFree: false,
           commission: COMMISSION, minDepositUsd: 20,
           laoMinDeposit: "ປະມານ 20 USD (ທະນາຄານລາວ USD)", laoMinWithdraw: "ປະມານ 20 USD",
           laoFee: "ບໍ່ມີ", email: "support@mail.exness.com" },
    licAdd: [L("BVI FSC", "vg", "2032226", "Exness (VG) Ltd")],
  },
  "interstellar-group": {
    set: { spreadFrom: 1.8, spreadGoldPoint: 32, newsSpreadCut: true, swapFree: true,
           commission: COMMISSION, minDepositUsd: 50,
           laoMinDeposit: "890,000 ກີບ · ປະມານ 50 USD", laoMinWithdraw: "760,000 ກີບ · ປະມານ 35 USD",
           laoFee: "ບໍ່ມີ", phone: "+357 23 020622", email: "support@fisg.com",
           registeredCity: "Kingstown", registeredIn: "vc" },
    licAdd: [L("FSA", "sc", "SD127", "Interstellar Financial Group Limited"),
             L("CySEC", "cy", "166/12"), L("FSCA", "za", "52343")],
  },
  "vantage": {
    set: { spreadFrom: 2.4, spreadGoldPoint: 35, newsSpreadCut: true, swapFree: false,
           commission: COMMISSION, phone: "1300 945 517", email: "support@vantagemarkets.com.au",
           registeredCity: "ຊິດນີ", registeredIn: "au" },
  },
  "iux": {
    set: { spreadFrom: 0.8, spreadGoldPoint: 14, newsSpreadCut: true, swapFree: false,
           commission: COMMISSION, minDepositUsd: 10,
           laoMinDeposit: "200,000 ກີບ · ປະມານ 30 USD", laoMinWithdraw: "50,000 ກີບ · ປະມານ 10 USD",
           laoFee: "ບໍ່ມີ", email: "support@iux.com" },
    licAdd: [L("ASIC", "au", "529610", "IUX Markets Limited")],
  },
  "oexn": {
    //  ລາຍດຽວທີ່ບໍ່ລົດ Spread ຊ່ວງຂ່າວ
    set: { spreadFrom: 1.6, spreadGoldPoint: 33, newsSpreadCut: false, swapFree: false,
           commission: COMMISSION, minDepositUsd: 10,
           laoMinDeposit: "ປະມານ 10 USD (ທະນາຄານລາວ USD)", laoMinWithdraw: "ປະມານ 10 USD",
           laoFee: "ບໍ່ມີ" },
    //  CMA ເຄັນຢາ ຍັງບໍ່ມີລະຫັດປະເທດໃນລະບົບ -> ປະຊ່ອງປະເທດຫວ່າງ ຈະບໍ່ມີທຸງ
    licSet: [L("CySEC", "cy", "423/22", "OEXN Limited"), L("FSC", "mu", "GB21026677"),
             L("CMA", "", "20200000503"), L("FSRA", "ae", "2025-00187"), L("ASIC", "au", "700450")],
  },
  "dupoin": {
    set: { spreadFrom: 1.2, spreadGoldPoint: 25, newsSpreadCut: true, swapFree: false,
           commission: COMMISSION, minDepositUsd: 10, maxLeverage: "1:1000",
           laoMinDeposit: "250,000 ກີບ · ປະມານ 10 USD", laoMinWithdraw: "250,000 ກີບ", laoFee: "ບໍ່ມີ",
           email: "support@dupoin.com", registeredCity: "Ebene", registeredIn: "mu" },
    //  ເຈົ້າຂອງສັ່ງ 4 ທັນວາ: ບໍ່ເອົາເບີໂທ (ເບີເກົ່າ +62 ອິນໂດເນເຊຍ)
    unset: ["phone"],
    licSet: [L("FSC", "mu", "GB26206263", "Dupoin — Investment Dealer"),
             L("ASIC", "au", "700319", "Dupoin International Pty Ltd")],
  },
  "kvb": {
    set: { spreadFrom: 1.8, spreadGoldPoint: 30, newsSpreadCut: true, swapFree: false,
           commission: COMMISSION, minDepositUsd: 10, maxLeverage: "1:1000",
           laoMinDeposit: "250,000 ກີບ · ປະມານ 10 USD", laoMinWithdraw: "250,000 ກີບ", laoFee: "ບໍ່ມີ",
           email: "support@kvbplus.com", registeredCity: "Ebene Cybercity", registeredIn: "mu" },
    licSet: [L("FSC", "mu", "GB26206294"), L("ASIC", "au", "700308")],
  },
}

const write = process.argv.includes("--write")
const docs = await client.fetch(
  `*[_type == "broker"]{ _id, name, "slug": slug.current, phone, "lic": licenses }`)

let n = 0
for (const doc of docs) {
  const d = DATA[doc.slug]
  if (!d) { console.log(`· ${doc.slug}: ไม่มีข้อมูลรอบนี้`); continue }
  const patch = { ...d.set }

  if (d.licSet) patch.licenses = d.licSet
  if (d.licAdd) {
    const have = new Set((doc.lic || []).map((x) => (x?.licenseNo || "").trim()).filter(Boolean))
    const add = d.licAdd.filter((x) => !have.has(x.licenseNo))
    if (add.length) patch.licenses = [...(doc.lic || []), ...add]
  }

  n++
  const bits = [`EURUSD ${patch.spreadFrom} pip`, `XAUUSD ${patch.spreadGoldPoint} point`,
                patch.newsSpreadCut ? "ລົດຊ່ວງຂ່າວ" : "ບໍ່ລົດຊ່ວງຂ່າວ"]
  if (patch.licenses) bits.push(`ໃບ ${patch.licenses.length} ໃບ`)
  if (d.unset) bits.push(`ລຶບ ${d.unset.join(",")}${doc.phone ? ` (ມີຢູ່: ${doc.phone})` : ""}`)
  console.log(`${write ? "→" : "·"} ${doc.name.padEnd(19)} ${bits.join(" · ")}`)

  if (write) {
    let p = client.patch(doc._id).set(patch)
    if (d.unset) p = p.unset(d.unset)
    await p.commit()
  }
}
console.log(write ? `\nเขียนแล้ว ${n} ราย` : `\nลองดูเท่านั้น — จะเขียน ${n} ราย · เติม --write เมื่อจะเขียนจริง`)
