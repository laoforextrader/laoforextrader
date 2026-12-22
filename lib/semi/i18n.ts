// Three languages for the Semi dashboard, chosen by the one switcher in the
// Navbar like every other page. This screen used to default to English and
// carry a picker of its own, on the reasoning that an instrument panel reads
// better in English; the owner retired that on 2026-12-22, because two
// switchers on one page disagreed with each other and a reader who pressed
// the flag in the Navbar watched the chrome change language while the panel
// below it did not.
//
// Trading terms are NOT translated — Manual/Semi/Auto, Buy/Sell, Equity, Grid
// and the rest stay in English in every language, because that is what the
// MT5 panel, the broker statement and the trader all say. Only prose moves.
// They live in TERMS and are merged into each dictionary, so adding a fourth
// language cannot accidentally translate one of them.

export type Lang = "en" | "th" | "lo"

const TERMS = {
  modes: ["Manual", "Semi", "Auto"] as const,
  buy: "Buy", sell: "Sell", close: "Close", stop: "Stop", closeAll: "Close all",
  firstLot: "First lot", grid: "Grid", guard: "Guard", reset: "Reset",
  equity: "Equity", floating: "Floating", balance: "Balance", today: "Today", free: "Free",
  meters: "Meters", trend: "Trend", speed: "Speed", atr: "ATR", spread: "Spread",
  level: "Level", lots: "Lots", be: "B/E", target: "Target", toGo: "To go", pl: "P/L",
  idle: "Idle", active: "Active", stopped: "Stopped", flat: "Flat",
  account: "Account", broker: "Broker", openPos: "Open positions",
  //  The key is printed on the EA panel and sent on WhatsApp in English;
  //  a translated label here is a label nobody can match to either.
  key: "Dashboard key",
  rounds: "Closed rounds", depth: "Depth", result: "Result", opened: "Opened",
  engines: "Engines", ladder: "Ladder",
}

const PROSE = {
  en: {
    yourAccounts: "Accounts already linked to this Google account",
    cookieBlocked: "The account is linked, but this browser did not keep the sign-in. Allow cookies for laoforextrader.com — or use a normal browser window rather than one inside another app — and connect again.",
    dash: "Dashboard", history: "History", owner: "Owner",
    online: "Live", offline: "EA offline", updated: "updated", secAgo: "s ago",
    setup: "Before you press", fullBasket: "full ladder",
    link: "Link your account", acctNo: "MT5 account number",
    addAnother: "Add another account", acctNew: "New MT5 account number",
    keyHelp: "The key is on the EA panel and in the Experts tab when the EA starts.",
    connect: "Connect", signInFirst: "Sign in to continue",
    linked: "Account linked. Waiting for the EA to report.",
    noAccounts: "No account linked yet.",
    confirmClose: "Close every open position on this account?",
    sent: "Command sent", failed: "Could not send",
    offlineNote: "The EA has not reported recently — the command expires in 60 seconds.",
    nothing: "Nothing open",
    waiting: "Waiting for the first report from the EA…",
    overCap: "Ladder is larger than this balance supports",
    guardHit: "Equity guard stopped new baskets",
    algoOff: "Algo Trading is off in MT5 — the EA cannot send orders",
    notifyTitle: "Phone alerts",
    notifyOn: "Alerts are sent to the MT5 app on your phone",
    notifyOff: "Alerts are off",
    notifyNoId: "No MetaQuotes ID in MT5 — add it under Tools → Options → Notifications",
    whyIdle: "Why it is not opening",
    signOut: "Exit dashboard", signIn: "Sign in again",
    remember: "Keep me signed in on this device for 30 days",
    exitNote: "Leaves the control panel only — you stay signed in to the website.",
    sessionLost: "Your sign-in has expired. Sign in again to control the EA.",
    offlineLock: "EA offline — the controls are locked until it reports again.",
    sending: "Sending…", queued: "Waiting for the EA to pick it up…", doneSent: "Done",
    noAnswer: "The EA has not collected that command yet.",
    curve: "Equity curve", collecting: "Collecting — the curve starts after a few minutes",
  },
  th: {
    yourAccounts: "บัญชีที่ผูกกับ Google นี้ไว้แล้ว",
    cookieBlocked: "ผูกบัญชีสำเร็จแล้ว แต่เบราว์เซอร์นี้ไม่เก็บการเข้าสู่ระบบไว้ · อนุญาตคุกกี้ให้ laoforextrader.com หรือเปิดในเบราว์เซอร์ปกติแทนการเปิดในแอป แล้วลองเชื่อมอีกครั้ง",
    dash: "แดชบอร์ด", history: "ประวัติ", owner: "เจ้าของบัญชี",
    online: "สด", offline: "EA ไม่ได้เชื่อมต่อ", updated: "อัปเดต", secAgo: " วิที่แล้ว",
    setup: "ตั้งค่าก่อนกด", fullBasket: "เต็มบันได",
    link: "ผูกบัญชีของคุณ", acctNo: "เลขบัญชี MT5",
    addAnother: "เพิ่มบัญชีใหม่", acctNew: "เลขบัญชี MT5 ที่จะเพิ่ม",
    keyHelp: "คีย์อยู่บนแผงของ EA และในแท็บ Experts ตอน EA เริ่มทำงาน",
    connect: "เชื่อมต่อ", signInFirst: "เข้าสู่ระบบก่อนใช้งาน",
    linked: "ผูกบัญชีแล้ว กำลังรอ EA ส่งข้อมูล",
    noAccounts: "ยังไม่ได้ผูกบัญชี",
    confirmClose: "ปิดไม้ทั้งหมดของบัญชีนี้ใช่ไหม",
    sent: "ส่งคำสั่งแล้ว", failed: "ส่งคำสั่งไม่สำเร็จ",
    offlineNote: "EA ยังไม่ได้ส่งข้อมูลมาสักพัก คำสั่งจะหมดอายุใน 60 วินาที",
    nothing: "ไม่มีไม้ที่เปิดอยู่",
    waiting: "กำลังรอข้อมูลชุดแรกจาก EA…",
    overCap: "บันไดใหญ่เกินทุนที่มี",
    guardHit: "Equity guard หยุดการเปิดตะกร้าใหม่แล้ว",
    algoOff: "ปุ่ม Algo Trading ใน MT5 ปิดอยู่ — EA ส่งคำสั่งไม่ได้",
    notifyTitle: "แจ้งเตือนเข้ามือถือ",
    notifyOn: "ส่งแจ้งเตือนเข้าแอป MT5 บนมือถือ",
    notifyOff: "ปิดการแจ้งเตือนอยู่",
    notifyNoId: "ยังไม่ได้ใส่ MetaQuotes ID ใน MT5 — ใส่ที่ Tools → Options → Notifications",
    whyIdle: "ทำไมยังไม่เปิดไม้",
    signOut: "ออกจาก Dashboard", signIn: "เข้าสู่ระบบอีกครั้ง",
    remember: "จำอุปกรณ์นี้ไว้ 30 วัน",
    exitNote: "ออกจากหน้าควบคุมเท่านั้น ยังล็อกอินเว็บไซต์อยู่",
    sessionLost: "การเข้าสู่ระบบหมดอายุ เข้าสู่ระบบใหม่เพื่อสั่งงาน EA",
    offlineLock: "EA ไม่ได้เชื่อมต่อ — ล็อกปุ่มควบคุมไว้จนกว่าจะส่งข้อมูลกลับมา",
    sending: "กำลังส่ง…", queued: "รอ EA มารับคำสั่ง…", doneSent: "สำเร็จ",
    noAnswer: "EA ยังไม่ได้มารับคำสั่งนี้",
    curve: "เส้นการเติบโต", collecting: "กำลังเก็บข้อมูล เส้นจะขึ้นหลังผ่านไปไม่กี่นาที",
  },
  lo: {
    yourAccounts: "ບັນຊີທີ່ຜູກກັບ Google ນີ້ໄວ້ແລ້ວ",
    cookieBlocked: "ຜູກບັນຊີສຳເລັດແລ້ວ ແຕ່ເບຣົາເຊີນີ້ບໍ່ເກັບການເຂົ້າສູ່ລະບົບໄວ້ · ອະນຸຍາດຄຸກກີ້ໃຫ້ laoforextrader.com ຫຼື ເປີດໃນເບຣົາເຊີປົກກະຕິແທນການເປີດໃນແອັບ ແລ້ວລອງເຊື່ອມອີກຄັ້ງ",
    dash: "ແດຊບອດ", history: "ປະຫວັດ", owner: "ເຈົ້າຂອງບັນຊີ",
    online: "ສົດ", offline: "EA ບໍ່ໄດ້ເຊື່ອມຕໍ່", updated: "ອັບເດດ", secAgo: " ວິນາທີກ່ອນ",
    setup: "ຕັ້ງຄ່າກ່ອນກົດ", fullBasket: "ເຕັມຂັ້ນໄດ",
    link: "ຜູກບັນຊີຂອງທ່ານ", acctNo: "ເລກບັນຊີ MT5",
    addAnother: "ເພີ່ມບັນຊີໃໝ່", acctNew: "ເລກບັນຊີ MT5 ທີ່ຈະເພີ່ມ",
    keyHelp: "ກະແຈຢູ່ເທິງແຜງຂອງ EA ແລະໃນແທັບ Experts ຕອນ EA ເລີ່ມເຮັດວຽກ",
    connect: "ເຊື່ອມຕໍ່", signInFirst: "ເຂົ້າລະບົບກ່ອນໃຊ້ງານ",
    linked: "ຜູກບັນຊີແລ້ວ ກຳລັງລໍຖ້າ EA ສົ່ງຂໍ້ມູນ",
    noAccounts: "ຍັງບໍ່ໄດ້ຜູກບັນຊີ",
    confirmClose: "ປິດໄມ້ທັງໝົດຂອງບັນຊີນີ້ແມ່ນບໍ່",
    sent: "ສົ່ງຄຳສັ່ງແລ້ວ", failed: "ສົ່ງຄຳສັ່ງບໍ່ສຳເລັດ",
    offlineNote: "EA ຍັງບໍ່ໄດ້ສົ່ງຂໍ້ມູນມາໄລຍະໜຶ່ງ ຄຳສັ່ງຈະໝົດອາຍຸໃນ 60 ວິນາທີ",
    nothing: "ບໍ່ມີໄມ້ທີ່ເປີດຢູ່",
    waiting: "ກຳລັງລໍຖ້າຂໍ້ມູນຊຸດທຳອິດຈາກ EA…",
    overCap: "ຂັ້ນໄດໃຫຍ່ເກີນທຶນທີ່ມີ",
    guardHit: "Equity guard ຢຸດການເປີດກະຕ່າໃໝ່ແລ້ວ",
    algoOff: "ປຸ່ມ Algo Trading ໃນ MT5 ປິດຢູ່ — EA ສົ່ງຄຳສັ່ງບໍ່ໄດ້",
    notifyTitle: "ແຈ້ງເຕືອນເຂົ້າມືຖື",
    notifyOn: "ສົ່ງແຈ້ງເຕືອນເຂົ້າແອັບ MT5 ເທິງມືຖື",
    notifyOff: "ປິດການແຈ້ງເຕືອນຢູ່",
    notifyNoId: "ຍັງບໍ່ໄດ້ໃສ່ MetaQuotes ID ໃນ MT5 — ໃສ່ທີ່ Tools → Options → Notifications",
    whyIdle: "ເປັນຫຍັງຍັງບໍ່ເປີດໄມ້",
    signOut: "ອອກຈາກ Dashboard", signIn: "ເຂົ້າລະບົບອີກຄັ້ງ",
    remember: "ຈື່ອຸປະກອນນີ້ໄວ້ 30 ວັນ",
    exitNote: "ອອກຈາກໜ້າຄວບຄຸມເທົ່ານັ້ນ ຍັງເຂົ້າລະບົບເວັບໄຊຢູ່",
    sessionLost: "ການເຂົ້າລະບົບໝົດອາຍຸ ເຂົ້າລະບົບໃໝ່ເພື່ອສັ່ງງານ EA",
    offlineLock: "EA ບໍ່ໄດ້ເຊື່ອມຕໍ່ — ລັອກປຸ່ມຄວບຄຸມໄວ້ຈົນກວ່າຈະສົ່ງຂໍ້ມູນກັບມາ",
    sending: "ກຳລັງສົ່ງ…", queued: "ລໍຖ້າ EA ມາຮັບຄຳສັ່ງ…", doneSent: "ສຳເລັດ",
    noAnswer: "EA ຍັງບໍ່ທັນມາຮັບຄຳສັ່ງນີ້",
    curve: "ເສັ້ນການເຕີບໂຕ", collecting: "ກຳລັງເກັບຂໍ້ມູນ ເສັ້ນຈະຂຶ້ນຫຼັງຜ່ານໄປບໍ່ຫຼາຍນາທີ",
  },
}

export type Dict = typeof PROSE.en & typeof TERMS
export const DICT: Record<Lang, Dict> = {
  en: { ...PROSE.en, ...TERMS },
  th: { ...PROSE.th, ...TERMS },
  lo: { ...PROSE.lo, ...TERMS },
}
