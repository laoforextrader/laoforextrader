// One document per contest round.
//
// Everything a round needs to exist lives here: the dates, the prizes, the
// rules text, the broker. Opening round 2 on a different broker is a new
// document in the Studio, never a code change — that was the whole point of
// the design. The pages read the newest non-finished round as "current".
//
// Text the public reads is a `localeText` object (en/th/lo) so the owner can
// write all three languages without touching the repo; the site's UI strings
// stay in lib/contest/i18n.ts.

const localeText = (name: string, title: string, rows?: number) => ({
  name,
  title,
  type: "object",
  fields: [
    { name: "en", title: "EN", type: rows ? "text" : "string", rows },
    { name: "th", title: "ไทย", type: rows ? "text" : "string", rows },
    { name: "lo", title: "ລາວ", type: rows ? "text" : "string", rows },
  ],
})

export const contestSchema = {
  name: "contest",
  title: "Contest — ຮອບແຂ່ງຂັນ",
  type: "document",
  fields: [
    { name: "title", title: "ຊື່ຮອບ", type: "string", validation: (R: any) => R.required(),
      description: 'ເຊັ່ນ "Round 1 — Exness Standard Cent"' },
    { name: "slug", title: "Slug (URL)", type: "slug", options: { source: "title", maxLength: 40 },
      validation: (R: any) => R.required() },
    {
      name: "status",
      title: "ສະຖານະ",
      type: "string",
      options: {
        list: [
          { title: "📝 ຮັບສະໝັກ (register)", value: "register" },
          { title: "🟢 ກຳລັງແຂ່ງ (live)",     value: "live" },
          { title: "🔎 ກຳລັງກວດຜົນ (judging)", value: "judging" },
          { title: "🏁 ຈົບແລ້ວ (done)",        value: "done" },
        ],
        layout: "radio",
      },
      initialValue: "register",
      validation: (R: any) => R.required(),
      description: "ເວັບໃຊ້ຄ່ານີ້ຕັດສິນວ່າຈະສະແດງປຸ່ມລົງທະບຽນ ຫຼື ກະດານຜົນ",
    },

    // ─── ໂບຣກເກີ ແລະ ບັນຊີ ───
    { name: "broker", title: "Broker", type: "string", initialValue: "Exness",
      validation: (R: any) => R.required() },
    { name: "accountType", title: "ປະເພດບັນຊີ", type: "string", initialValue: "Standard Cent" },
    { name: "startBalance", title: "ທຶນເລີ່ມຕົ້ນ", type: "number", initialValue: 100000,
      validation: (R: any) => R.required() },
    { name: "currency", title: "ສະກຸນ", type: "string", initialValue: "cent" },
    { name: "symbol", title: "Symbol ທີ່ໃຫ້ເທຣດ", type: "string", initialValue: "XAUUSD" },
    { name: "brokerSignupUrl", title: "ລິ້ງເປີດບັນຊີກັບໂບຣກເກີ", type: "url",
      description: "ປຸ່ມຂັ້ນຕອນທີ 1 ຂອງໜ້າແຂ່ງຂັນຈະພາໄປທີ່ນີ້" },

    // ─── ວັນເວລາ (ທຸກຄ່າເປັນເວລາເຊີບເວີຂອງໂບຣກ) ───
    { name: "registerOpenAt", title: "ເປີດຮັບສະໝັກ",  type: "datetime" },
    { name: "startAt",  title: "ເລີ່ມແຂ່ງ",            type: "datetime", validation: (R: any) => R.required() },
    //  ເວລາທີ່ຕະຫຼາດເປີດຈິງ — ບໍ່ແມ່ນເວລາທີ່ປະກາດວ່າເລີ່ມແຂ່ງ
    //
    //  ຮອບ 2 ປະກາດເລີ່ມ 08:00 ແຕ່ຄຳເປີດຕັ້ງແຕ່ 05:00. ໄມ້ທີ່ເປີດໃນ
    //  ຊ່ວງນັ້ນບໍ່ແມ່ນການລັກເທຣດກ່ອນເວລາ — ມັນເປັນພຽງຕະຫຼາດເປີດກ່ອນ
    //  ນາລິກາຂອງເຮົາ. ປະຫວ່າງໄວ້ = ໃຊ້ເວລາເລີ່ມແຂ່ງຕາມເກົ່າ.
    { name: "tradeFromAt", title: "ຕະຫຼາດເປີດ (ນັບການເທຣດກ່ອນເວລາແຕ່ນີ້)", type: "datetime",
      description: "ປະຫວ່າງໄວ້ໄດ້ ຖ້າຮອບນີ້ເລີ່ມພ້ອມຕະຫຼາດເປີດພໍດີ" },
    { name: "endAt",    title: "ຈົບການແຂ່ງຂັນ",        type: "datetime", validation: (R: any) => R.required() },
    { name: "announceAt", title: "ປະກາດຜົນ",           type: "datetime" },

    //  ປະຕູຫຼັງສຳລັບຄົນທີ່ສະໝັກບໍ່ທັນ.
    //
    //  ການເລື່ອນ "ເລີ່ມແຂ່ງ" ໄປຂ້າງໜ້າເພື່ອເປີດຮັບສະໝັກຄືນ ຈະລັອກ EA
    //  ຂອງທຸກຄົນທີ່ກຳລັງແຂ່ງຢູ່ ແລະ EA ຈະປິດໄມ້ທີ່ເປີດຄ້າງໄວ້ທັງໝົດ —
    //  ຢ່າເຮັດ. ຄ່ານີ້ເປີດແຕ່ຟອມສະໝັກເທົ່ານັ້ນ ບໍ່ແຕະຢ່າງອື່ນເລີຍ.
    //  ມັນເປັນ "ເວລາ" ບໍ່ແມ່ນ "ສະວິດ" ເພື່ອໃຫ້ມັນປິດຕົວເອງ.
    { name: "lateRegisterUntil", title: "ເປີດຮັບສະໝັກຊ້າຮອດ (ຊົ່ວຄາວ)", type: "datetime",
      description: "ວ່າງ = ປິດ · ໃສ່ເວລາແລ້ວຟອມ /contest/register ຈະເປີດຮອດເວລານັ້ນ ເຖິງວ່າຮອບກຳລັງແຂ່ງຢູ່. ກະດານ ແລະ EA ບໍ່ຮູ້ເລື່ອງນີ້." },

    //  ເກນຕັດສິນ. ປະລ່ອຍວ່າງ = ບໍ່ມີເກນ (ຮອບ 1 ບໍ່ໄດ້ຕັ້ງ ຈຶ່ງບໍ່ຖືກໃຊ້ຍ້ອນຫຼັງ).
    //  ຜູ້ຊະນະ = ກຳໄລສູງສຸດ ໃນກຸ່ມທີ່ຜ່ານເກນເຫຼົ່ານີ້.
    { name: "ddLimitPct", title: "Drawdown ສູງສຸດທີ່ຍອມໄດ້ (%)", type: "number",
      description: "ວ່າງ = ບໍ່ຈຳກັດ · ເກີນນີ້ = ບໍ່ມີສິດຮັບລາງວັນ (ຍັງຢູ່ໃນຕາຕະລາງ)" },
    { name: "minTradeDays", title: "ຈຳນວນວັນທີ່ຕ້ອງເທຣດ (ຕ່ຳສຸດ)", type: "number" },
    { name: "minTrades", title: "ຈຳນວນອໍເດີ້ (ຕ່ຳສຸດ)", type: "number" },
    //  ຖ້າ EA ຖືກປິດ ຫຼື ປິດຄອມພິວເຕີ ຕົວເລກບົນກະດານຈະຄ້າງ — ການປ່ອຍໃຫ້ຕົວເລກ
    //  ທີ່ຄ້າງຍັງຖືອັນດັບຢູ່ ເທົ່າກັບການຫຼອກລວງຜູ້ແຂ່ງຄົນອື່ນ
    { name: "staleHours", title: "ບໍ່ອັບເດດເກີນ (ຊົ່ວໂມງ) = ບໍ່ຕິດອັນດັບ", type: "number",
      description: "ວ່າງ = ບໍ່ກວດ · ແນະນຳ 12" },

    // --- sponsors ---
    // Who paid for the round. Kept on the round rather than site-wide,
    // because the answer changes between rounds and the archive has to keep
    // showing whoever backed THAT one.
    {
      name: "sponsors",
      title: "ຜູ້ສະໜັບສະໜູນ",
      type: "array",
      of: [{
        type: "object",
        name: "sponsor",
        fields: [
          { name: "name", title: "ຊື່", type: "string", validation: (R: any) => R.required() },
          { name: "logo", title: "ໂລໂກ້", type: "image", options: { hotspot: true } },
          { name: "url",  title: "ລິ້ງ", type: "url" },
          localeText("role", "ບົດບາດ (ເຊັ່ນ ໂບຣກເກີ ຫຼື ລາງວັນ)"),
        ],
        preview: {
          select: { title: "name", subtitle: "role.en", media: "logo" },
        },
      }],
    },

    // ─── ລາງວັນ ───
    {
      name: "prizes",
      title: "ລາງວັນ",
      type: "array",
      of: [{
        type: "object",
        name: "prize",
        fields: [
          { name: "place", title: "ອັນດັບ", type: "number" },
          { name: "amount", title: "ຈຳນວນ (USD)", type: "number" },
          localeText("label", "ຂໍ້ຄວາມ (ຖ້າບໍ່ແມ່ນເງິນສົດ)"),
        ],
        preview: {
          select: { place: "place", amount: "amount", label: "label.en" },
          prepare: ({ place, amount, label }: any) => ({
            title: `#${place ?? "?"} — ${amount ? "$" + amount : label ?? ""}`,
          }),
        },
      }],
    },
    {
      name: "perks",
      title: "ສິດທິພິເສດ (ເຊັ່ນ VPS ຟຣີ 5 ຄົນທຳອິດ)",
      type: "array",
      of: [{ type: "object", name: "perk", fields: [localeText("text", "ຂໍ້ຄວາມ")] }],
    },
    //  ບ່ອນຂຽນລາງວັນທີ່ບໍ່ແມ່ນເງິນ (ເຊັ່ນ ລາງວັນຊົມເຊີຍ ຂອງທີ່ລະນຶກ)
    //  ຕາຕະລາງລາງວັນສະແດງສະເພາະຈຳນວນເງິນ ສ່ວນແຖວນີ້ເປັນຂໍ້ຄວາມ
    localeText("prizeNote", "ແຖວທ້າຍຕາຕະລາງລາງວັນ (ບໍ່ບັງຄັບ)", 2),
    //  The payout line under the prize pool. Left empty the page uses its
    //  own wording; fill it only when this round's broker pays differently,
    //  so a finished round keeps the terms it actually ran under.
    localeText("poolNote", "ແຖວໃຕ້ຕົວເລກເງິນລາງວັນລວມ (ບໍ່ບັງຄັບ)", 2),
    { name: "earlyBirdCount", title: "ຈຳນວນຄົນທຳອິດທີ່ໄດ້ສິດທິພິເສດ", type: "number", initialValue: 5,
      description: "ເວັບນັບລຳດັບການລົງທະບຽນເອງ ແລະ ຕິດປ້າຍໃຫ້ຜູ້ທີ່ຢູ່ໃນຈຳນວນນີ້" },

    // ─── ກະຕິກາ ───
    {
      name: "rules",
      title: "ກະຕິກາ (ຂໍ້ຕໍ່ຂໍ້)",
      type: "array",
      of: [{ type: "object", name: "rule", fields: [localeText("text", "ຂໍ້ຄວາມ")] }],
    },
    //  ເງື່ອນໄຂຂອງໂບຣກເກີ ແຍກຈາກກະຕິກາຂອງການແຂ່ງຂັນ
    //  ຄົນອ່ານຕ້ອງຮູ້ວ່າໃຜເປັນຜູ້ຕັ້ງເງື່ອນໄຂ — ຂອງພວກເຮົາ ຫຼື ຂອງໂບຣກ
    {
      name: "prizeTerms",
      title: "ເງື່ອນໄຂການຮັບລາງວັນຂອງໂບຣກເກີ (ຂໍ້ຕໍ່ຂໍ້)",
      type: "array",
      of: [{ type: "object", name: "prizeTerm", fields: [localeText("text", "ຂໍ້ຄວາມ")] }],
    },
    { name: "maxEntries", title: "ຮັບສູງສຸດ (0 = ບໍ່ຈຳກັດ)", type: "number", initialValue: 0 },

    // ─── ຜົນ (ໃສ່ຕອນປະກາດ) ───

    //  ສະວິດປະກາດຜົນ. ຕາບໃດທີ່ຍັງບໍ່ຕິກ ເວັບຍັງສະແດງໜ້າເກົ່າຢູ່
    //  ເຖິງວ່າວັນຈົບຈະຜ່ານໄປແລ້ວ — ຍ້ອນຕົວເລກຂອງບາງບັນຊີຄ້າງຢູ່
    //  ຫຼາຍວັນຫຼັງ EA ຢຸດສົ່ງ ແລະ ມີແຕ່ຄົນເຂົ້າໄປເບິ່ງບັນຊີຈຶ່ງຮູ້ຄວາມຈິງ.
    {
      name: "resultsPublished",
      title: "🏆 ປະກາດຜົນຢ່າງເປັນທາງການ",
      type: "boolean",
      initialValue: false,
      description:
        "ຕິກເມື່ອກວດທຸກບັນຊີແລ້ວ ແລະ ຕື່ມ 'ຜູ້ຊະນະ' ຂ້າງລຸ່ມຄົບ · ຕິກແລ້ວໜ້າແຂ່ງຂັນຈະປ່ຽນເປັນໜ້າສະຫຼຸບຜົນທັນທີ",
    },
    localeText("finalNote", "ຂໍ້ຄວາມໃຕ້ແທ່ນລາງວັນ (ບໍ່ບັງຄັບ)", 2),
    localeText("recap", "ສະຫຼຸບຮອບ (ສຳລັບໜ້າປະຫວັດການແຂ່ງຂັນ)", 3),
    {
      name: "winners",
      title: "ຜູ້ຊະນະ",
      type: "array",
      of: [{
        type: "object",
        name: "winner",
        fields: [
          { name: "place", title: "ອັນດັບ", type: "number" },
          { name: "entry", title: "ຜູ້ແຂ່ງ", type: "reference", to: [{ type: "contestEntry" }] },
          { name: "verifiedProfit", title: "ກຳໄລທີ່ຢືນຢັນແລ້ວ", type: "number" },
          { name: "note", title: "ໝາຍເຫດ", type: "string" },
        ],
      }],
    },
  ],
  preview: {
    select: { title: "title", status: "status", start: "startAt" },
    prepare: ({ title, status, start }: any) => ({
      title: title ?? "Contest",
      subtitle: `${status ?? "?"} · ${start ? new Date(start).toISOString().slice(0, 10) : "no date"}`,
    }),
  },
}
