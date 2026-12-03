//  Dupoin ແລະ KVB: ຂໍ້ຄວາມລີວິວຍັງເລົ່າເລື່ອງ WikiFX ອິນໂດເນເຊຍ ແລະ Comoros
//  ຂະນະທີ່ຕາຕະລາງໃບອະນຸຍາດຂຶ້ນເປັນ ມົຣິຊຽສ ແລະ ASIC ແລ້ວ — ໜ້າດຽວເວົ້າສອງຢ່າງ
//  ເຈົ້າຂອງສັ່ງ 4 ທັນວາ: ເອົາຂໍ້ມູນຕາມເວັບທາງການຂອງເຂົາເອງ
import { createClient } from "@sanity/client"
import { readFileSync, existsSync } from "node:fs"
if (existsSync(".env.local")) for (const l of readFileSync(".env.local","utf8").split(/\r?\n/)) {
  const m=l.match(/^([A-Z0-9_]+)=(.*)$/); if(m&&!process.env[m[1]]) process.env[m[1]]=m[2].replace(/^["']|["']$/g,"") }
const client = createClient({ projectId:"f8cr9afb", dataset:"production", apiVersion:"2025-04-25",
  token: process.env.SANITY_API_TOKEN, useCdn:false })

const T = {
  dupoin: {
    regulation:
      "FSC ມົຣິຊຽສ GB26206263 · ASIC ອົດສະຕຣາລີ AFSL 700319 (Dupoin International Pty Ltd) — ຕາມເວັບທາງການຂອງ Dupoin, ກວດ 4 ທັນວາ 2026",
    description:
      "Dupoin ລະບຸໃບອະນຸຍາດໄວ້ໃນເວັບຂອງຕົນເອງສອງໃບ: FSC ມົຣິຊຽສ ເລກ GB26206263 (Investment Dealer) ແລະ ASIC ອົດສະຕຣາລີ AFSL 700319 ໃນນາມ Dupoin International Pty Ltd. " +
      "ທີ່ຢູ່ຈົດທະບຽນແມ່ນ Ebene, ມົຣິຊຽສ ເຊິ່ງເປັນເຂດ offshore. " +
      "ກ່ອນນີ້ໜ້ານີ້ອ້າງຂໍ້ມູນຈາກ WikiFX ທີ່ສະແດງ BAPPEBTI ແລະ JFX ຂອງອິນໂດເນເຊຍ ພ້ອມທີ່ຢູ່ຢູ່ເກາະ Anjouan (Comoros) — ສອງຢ່າງນັ້ນບໍ່ປາກົດໃນເວັບທາງການຂອງເຂົາ ຈຶ່ງຖອດອອກ. " +
      "ສອງຢ່າງທີ່ເຮັດໃຫ້ມັນໜ້າສົນໃຈສຳລັບຄົນລາວຄື ຝາກ-ຖອນເປັນເງິນກີບຜ່ານທະນາຄານລາວໄດ້ ຂັ້ນຕ່ຳ 250,000 ກີບ ແລະ Spread ແຄບ (EURUSD 12 point · ຄຳ 25 point ຈາກບັນຊີ Standard). " +
      "ແນະນຳໃຫ້ເລີ່ມດ້ວຍທຶນນ້ອຍ ແລະ ທົດລອງຖອນເງິນອອກຄັ້ງໜຶ່ງກ່ອນ.",
    excerpt:
      "ລີວິວ Dupoin — ຝາກ-ຖອນເປັນເງິນກີບຜ່ານທະນາຄານລາວ, Spread ຄຳ 25 point / EURUSD 12 point ຈາກບັນຊີ Standard, ເທຣດຜ່ານ MT5 ແລະ ແອັບຂອງໂບຣກເກີເອງ. ໃບອະນຸຍາດ FSC ມົຣິຊຽສ ແລະ ASIC.",
    pros: [
      "ຝາກ-ຖອນເປັນເງິນກີບຜ່ານທະນາຄານລາວ ຂັ້ນຕ່ຳ 250,000 ກີບ",
      "Spread ຄຳ 25 point — ແຄບທີ່ສຸດໃນສາມໂບຣກເກີໃໝ່ນີ້",
      "Spread EURUSD 12 point ຈາກບັນຊີ Standard",
      "ມີແອັບຂອງໂບຣກເກີເອງ ນອກຈາກ MT5",
    ],
    cons: [
      "ໃບອະນຸຍາດເປັນຂອງ FSC ມົຣິຊຽສ ແລະ ASIC ບໍ່ແມ່ນຜູ້ກຳກັບລະດັບ Top-tier",
      "ທີ່ຢູ່ຈົດທະບຽນຢູ່ Ebene, ມົຣິຊຽສ ເຊິ່ງເປັນເຂດ offshore",
      "ເປັນໂບຣກເກີໃໝ່ ປະຫວັດການດຳເນີນງານຍັງສັ້ນ",
      "ບໍ່ມີ MT4 — ມີແຕ່ MT5 ກັບແອັບຂອງໂບຣກເກີເອງ",
      "ບໍ່ມີເບີໂທປະກາດໄວ້ໃນເວັບ",
    ],
  },
  kvb: {
    regulation:
      "FSC ມົຣິຊຽສ GB26206294 · ASIC ອົດສະຕຣາລີ AFSL 700308 — ຕາມເວັບທາງການຂອງ KVB, ກວດ 4 ທັນວາ 2026",
    description:
      "KVB ໃຫ້ບໍລິການຜ່ານ KVB Plus (ເວັບຫຼັກ kvbplus.com) ແລະ ເທຣດໄດ້ທັງ MT4 ແລະ MT5. ຮອງຮັບບັນຊີເງິນກີບ ຝາກ-ຖອນຜ່ານທະນາຄານລາວໄດ້ ຂັ້ນຕ່ຳ 250,000 ກີບ. " +
      "ໃບອະນຸຍາດທີ່ເຂົາລະບຸໄວ້ໃນເວັບຂອງຕົນເອງແມ່ນ FSC ມົຣິຊຽສ ເລກ GB26206294 ແລະ ASIC ອົດສະຕຣາລີ AFSL 700308 · ທີ່ຢູ່ຈົດທະບຽນແມ່ນ Ebene Cybercity, ມົຣິຊຽສ. " +
      "ກ່ອນນີ້ໜ້ານີ້ອ້າງ WikiFX ທີ່ສະແດງໃບ BAPPEBTI ຂອງອິນໂດເນເຊຍ ໃນນາມ PT KVB Futures Indonesia — ບໍ່ປາກົດໃນເວັບທາງການຂອງເຂົາ ຈຶ່ງຖອດອອກ. " +
      "Spread ຈາກບັນຊີ Standard ແມ່ນ ຄຳ 30 point ແລະ EURUSD 18 point. " +
      "ອີກຢ່າງທີ່ຄວນຮູ້: ລິ້ງສະໝັກທີ່ແຜ່ກັນຢູ່ໃຊ້ໂດເມນ kvbonline.net ເຊິ່ງບໍ່ແມ່ນໂດເມນຫຼັກ — ໃຫ້ກວດກັບ Support ຂອງໂບຣກເກີວ່າເປັນໂດເມນທາງການກ່ອນຝາກເງິນ.",
    excerpt:
      "ລີວິວ KVB — ຝາກ-ຖອນເປັນເງິນກີບຜ່ານທະນາຄານລາວໄດ້, Spread ຄຳ 30 point / EURUSD 18 point ຈາກບັນຊີ Standard, ເທຣດຜ່ານ MT4 ແລະ MT5. ໃບອະນຸຍາດ FSC ມົຣິຊຽສ ແລະ ASIC.",
    pros: [
      "ຝາກ-ຖອນເປັນເງິນກີບຜ່ານທະນາຄານລາວ ຂັ້ນຕ່ຳ 250,000 ກີບ",
      "Spread ຄຳ 30 point ຈາກບັນຊີ Standard",
      "ມີທັງ MT4 ແລະ MT5",
      "ມີແອັບຂອງໂບຣກເກີເອງ ນອກຈາກ MetaTrader",
    ],
    cons: [
      "ລິ້ງສະໝັກໃຊ້ໂດເມນ kvbonline.net ທີ່ບໍ່ແມ່ນໂດເມນຫຼັກຂອງໂບຣກເກີ",
      "ທີ່ຢູ່ຈົດທະບຽນຢູ່ Ebene Cybercity, ມົຣິຊຽສ ເຊິ່ງເປັນເຂດ offshore",
      "ໃບອະນຸຍາດເປັນຂອງ FSC ມົຣິຊຽສ ແລະ ASIC ບໍ່ແມ່ນຜູ້ກຳກັບລະດັບ Top-tier",
      "ບໍ່ມີເບີໂທປະກາດໄວ້ໃນເວັບ",
    ],
  },
}

const write = process.argv.includes("--write")
for (const [slug, patch] of Object.entries(T)) {
  const d = await client.fetch(`*[_type=="broker" && slug.current==$s][0]{_id,name,regulation}`, { s: slug })
  console.log(`${write ? "→" : "·"} ${d.name}`)
  console.log(`    ເກົ່າ: ${d.regulation}`)
  console.log(`    ໃໝ່ : ${patch.regulation}`)
  console.log(`    ຂໍ້ດີ ${patch.pros.length} ແຖວ · ຂໍ້ເສຍ ${patch.cons.length} ແຖວ · description ${patch.description.length} ຕົວອັກສອນ`)
  if (write) await client.patch(d._id).set(patch).commit()
}
console.log(write ? "\nເ�ขียนแล้ว" : "\nลองดูเท่านั้น — เติม --write เมื่อจะเขียนจริง")
