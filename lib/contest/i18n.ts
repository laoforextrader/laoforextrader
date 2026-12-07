// UI strings for the contest pages, in the site's three languages.
//
// Only the furniture lives here. Everything the owner may want to reword
// between rounds — rules, prizes, perks — comes from the `contest` document
// in Sanity, already written in all three languages.
//
// Trading terms stay in English in every language, the same rule the Semi
// dashboard follows: that is what MT5, the broker statement and the trader
// all say.

export type Lang = "en" | "th" | "lo"
export const LANGS: Lang[] = ["en", "th", "lo"]
export const LANG_LABEL: Record<Lang, string> = { en: "EN", th: "ไทย", lo: "ລາວ" }

export function pickLang(v: unknown): Lang {
  return v === "th" || v === "lo" || v === "en" ? v : "lo"
}

/**
 * A short date that renders identically on the server and in the browser.
 *
 * `toLocaleDateString` cannot be used for this. Node ships the full CLDR and
 * formats lo-LA as ວັນທີ ພ.ຈ.; Chrome on Windows has no Lao calendar data and
 * falls back to English. The two disagree, React calls that a hydration
 * failure, throws away the server tree and re-renders — which also resets
 * <html class="dark"> and dropped the whole contest page back to the light
 * palette. The month names below are CLDR's own, lifted from Node's ICU.
 *
 * Dates are shifted to Lao time (UTC+7) before being read, then read with
 * getUTC* so that the server and the browser still agree digit for digit.
 * The reader's own machine clock must never move the day; only Laos does.
 */
const MONTHS: Record<Lang, string[]> = {
  lo: ["ມ.ກ.", "ກ.ພ.", "ມ.ນ.", "ມ.ສ.", "ພ.ພ.", "ມິ.ຖ.", "ກ.ລ.", "ສ.ຫ.", "ກ.ຍ.", "ຕ.ລ.", "ພ.ຈ.", "ທ.ວ."],
  th: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
}

/** Vientiane is UTC+7 all year — Laos has never run daylight saving. */
export const LAO_SHIFT_MS = 7 * 60 * 60 * 1000
export const LAO_TZ = "Asia/Vientiane"

/** A date and the time of day, both in Lao time. Same hydration rules. */
export function shortDayTime(iso: string | undefined, lang: Lang): string {
  if (!iso) return "\u2014"
  const d = new Date(Date.parse(iso) + LAO_SHIFT_MS)
  if (Number.isNaN(d.getTime())) return "\u2014"
  const hh = String(d.getUTCHours()).padStart(2, "0")
  const mm = String(d.getUTCMinutes()).padStart(2, "0")
  return `${d.getUTCDate()} ${MONTHS[lang][d.getUTCMonth()]} ${hh}:${mm}`
}

export function shortDay(iso: string | undefined, lang: Lang): string {
  if (!iso) return "—"
  const d = new Date(Date.parse(iso) + LAO_SHIFT_MS)
  if (Number.isNaN(d.getTime())) return "—"
  return `${d.getUTCDate()} ${MONTHS[lang][d.getUTCMonth()]}`
}

/** Pull one language out of a Sanity locale object, falling back sensibly. */
/**
 * Fill {start} {end} {announce} {open} {broker} {symbol} {balance} in a round's
 * own text from that round's own fields.
 *
 * Written text that repeats a date is text that goes stale the first time the
 * date moves — and nothing checks it, because to the site it is just a
 * sentence. The round carries the dates; the sentence should ask for them.
 */
export function fill(text: string, vars: Record<string, string | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (whole, k) => vars[k] ?? whole)
}

export function loc(v: { en?: string; th?: string; lo?: string } | undefined, lang: Lang): string {
  if (!v) return ""
  return v[lang] || v.en || v.lo || v.th || ""
}

const TERMS = {
  equity: "Equity", balance: "Balance", profit: "Profit", drawdown: "Drawdown",
  lots: "Lots", trades: "Trades", demo: "Demo", broker: "Broker", server: "Server",
  login: "Login", vps: "VPS", ea: "EA",
}

const PROSE = {
  en: {
    pageTitle: "Demo Trading Contest",
    heroA: "Demo gold trading contest", heroGold: "XAUUSD", heroB: "with TheRocket EA",
    heroLede: "Everyone starts at {bal} with the same EA. Biggest profit at market close on the last trading day wins.",
    startsOn: "starts", takes: "takes",
    prizePool: "Prize pool", poolNote: "Paid in cash within 3 days of the result",
    balance: "Balance", sameForAll: "the same for everyone",
    equity: "Equity", floating: "floating",
    schedule: "Schedule", serverTime: "Lao time (UTC+7)",
    phRegister: "Registration open", phRegisterNote: "Each account is checked and approved by hand",
    phStart: "Contest starts", phStartNote: "Everyone starts together when the market opens",
    phEnd: "Contest ends", phEndNote: "Market close on the tenth trading day",
    phAnnounce: "Result announced", phAnnounceNote: "After the result has been checked",
    installTitle: "Install the contest EA", installLede: "About three minutes. Works on a PC or a VPS, and you can do it at the weekend — no need to wait for the market to open.",
    afterApproval: "after your entry is approved",
    dl1: "Download and install", dl1Note: "Paste this into PowerShell.",
    dlCmdNote: "If your machine opens cmd rather than PowerShell (most VPS do), use this one instead.",
    dlAfter: "The installer puts the EA into your MT5 folder and opens MetaTrader for you.",
    web1: "Allow WebRequest", webOnce: "once per machine",
    webWarn: "Without this the EA still trades, but it cannot report to the leaderboard — and we cannot approve your entry.",
    webA: "In MT5 open Tools → Options → Expert Advisors",
    webB: "Tick Allow WebRequest for listed URL",
    webC: "Add https://www.laoforextrader.com and press OK",
    run1: "Enter your contest code",
    runA: "Open an XAUUSDm chart on M5",
    runB: "Drag the EA onto the chart and paste the ContestCode you got on WhatsApp",
    runC: "Turn Algo Trading on, so the button is green",
    chk1: "Check it worked", chkIn: "within a minute",
    chkNote: "If it says WebRequest blocked, go back to step 2. If it says code not found, the code is wrong.",
    copy: "copy",
    tagline: "Trade a demo account with our Semi EA. Biggest profit wins.",
    register: "Register",
    registerOpen: "Registration is open",
    registerClosed: "Registration is closed",
    seatsLeft: "seats left", seatsFull: "All seats taken for this round",
    watchOnly: "Registration is closed — the board below is live for everyone to watch.",
    nextRound: "The next round opens when this one finishes.",
    startsIn: "Starts in", endsIn: "Ends in", resultsIn: "Results in",
    live: "Running now", judging: "Checking results", finished: "Finished",
    prizes: "Prizes", perks: "Early bird", rules: "Rules", leaderboard: "Leaderboard",
    prizeTerms: "Prize conditions from the broker",
    rank: "Rank", trader: "Trader", account: "Account", lastSeen: "Last update",
    noEntries: "No one on the board yet. The first numbers appear when the EA starts sending.",
    unverified: "The result will be checked again before it is final.",
    howTitle: "How to join",
    how: [
      "Open a {broker} account — skip this if you already have one.",
      "Create a Standard DEMO account in MT5.",
      "Top the demo up to the starting balance in the requirements below. Everyone starts from the same number.",
      "Fill in the form on this page — you get your entry code straight away.",
      "Install the contest EA, put the entry code in its settings, and leave it running before the start time.",
    ],
    myEntry: "Your entry", yourCode: "Your entry code", copied: "Copied", applicant: "Your details",
    signInFirst: "Sign in with Google to register",
    name: "Name shown on the board", contact: "WhatsApp number", country: "Country",
    countryPick: "Choose your country", avatar: "Your mark on the board", avatarHint: "Optional — leave it and we give you one nobody else has.",
    contactHelp: "We send your approval and the contest updates here. Type your number with the 20, for example 20 9xxxxxxx.",
    intlNumber: "Not a Lao number?", laoNumber: "Lao number",
    mtLogin: "MT5 account number", mtServer: "MT5 server",
    investor: "MT5 investor password (read-only)",
    investorHelp: "The investor password only lets us LOOK at the account — it cannot trade, deposit or withdraw. We need it to check your account before the contest and to verify the result afterwards. It is stored encrypted and is never shown on the site.",
    pendingNote: "Install the EA next and put this code into it. Once your EA reports in we check the account and confirm your place on WhatsApp.",
    installNow: "Install the EA", perkYours: "You are in the first few — your free VPS is on its way on WhatsApp.",
    submit: "Get my entry code", submitting: "Registering…",
    doneTitle: "You are registered",
    doneBody: "Keep this code. Put it in the contest EA's settings — it is how the board knows the account is yours.",
    errAlready: "You have already registered for this round.",
    errLogin: "That MT5 account number is already registered.",
    errPhone: "That WhatsApp number is already registered for this round. One entry per person.",
    errClosed: "Registration for this round is closed.",
    errFull: "This round is full.",
    errBlocked: "This account cannot enter the contest. Message us on WhatsApp if you think that is a mistake.",
    errGeneric: "Something went wrong. Try again.",
    earlyBirdYou: "You are in the first few — the VPS perk is yours.",
    winners: "Winners", verified: "verified", spotsLeft: "spots left",
    openAccount: "Open a {broker} account", requirements: "Requirements to enter",
    reqAccountReady: "A {broker} demo account already opened and ready",
    reqRunner: "A VPS or a computer that can keep the EA running",
    agreeReady: "I have a VPS, or a computer that can run the EA 24 hours a day",
    agreeHint: "The EA has to keep running for the whole contest. Shut the machine down, or close the EA, and your account stops reporting — with no update for more than 12 hours your name stops holding a rank until it reports again.",
    startingBalance: "Starting balance",
    archive: "Past rounds", viewRound: "View round",
    historyTitle: "Contest history", historyLede: "Every round we have run, its winners and who backed it. The numbers are the contestants' own, left exactly as the EAs last reported them.", historyEmpty: "No round has finished yet.", sponsoredBy: "Sponsored by", sponsors: "Sponsors", usedThisRound: "What this round uses", liveNow: "live order", allRounds: "All rounds",
    days: "d", hours: "h", minutes: "m", seconds: "s",
    waitingEa: "waiting for EA", blown: "account blown", flagged: "under review",
    notEligible: "not eligible for a prize", ddOver: "drawdown over",
    fewTrades: "too few orders", fewDays: "too few trading days",
    noUpdate: "no update for", hoursShort: "h", lastUpdate: "updated", hoursAgo: "h ago",
    avatarPhoto: "Use my profile picture",
    checkedByHand: "checked by hand",
    finalTitle: "Final results", roundClosed: "Round closed",
    finalLede: "The round is over. Every account was opened and checked by hand before this page went up — a stalled EA can keep reporting a profit for days after the account itself is gone.",
    champion: "Champion", place2: "Runner-up", place3: "Third place",
    vacant: "Not awarded", vacantWhy: "no other entry finished in profit",
    finalStandings: "Full standings", prizeLabel: "Prize",
    entered: "entered", inProfit: "finished in profit", wipedOut: "accounts blown",
    thanksAll: "Thank you to everyone who took part.",
    ruleHead: "How the winner is decided", ruleProfit: "Most profit wins — among the entries that stay inside both limits",
    ruleDd: "Maximum drawdown no higher than", ruleMin: "and at least",
    ruleDays: "days traded", ruleOrders: "orders",
    waPreview: "We will message you on",
    dlOr: "Or download the file yourself",
    dlManual: "Download the EA",
    dlManualNote: "Use this if you would rather not run a command. In MT5: File -> Open Data Folder -> MQL5 -> Experts, put the file there, then right-click Navigator and press Refresh.",
    dlSize: "file size",
    meTitle: "Your entry", meBookmark: "Save this page — your code is always here.",
    meSeen: "EA last reported", meNoSeen: "Your EA has not reported yet",
    meStatusPending: "Waiting for your EA · we approve once it reports",
    meStatusApproved: "Approved — you are in the contest",
    meStatusFlagged: "Under review — we will message you on WhatsApp",
    meStatusBlown: "Account blown — you stay on the board",
    meStatusDq: "Disqualified",
    meStarts: "Contest starts", meAccount: "MT5 account",
    meSwitch: "Registered with a different Google account?",
    boardLocked: "The board opens when the contest starts",
    boardLockedNote: "Nothing is traded yet, so there is nothing to rank.",
  },
  th: {
    pageTitle: "การแข่งขันเทรดบัญชีเดโม",
    heroA: "แข่งเทรดทองบัญชีเดโม", heroGold: "XAUUSD", heroB: "ด้วย TheRocket EA",
    heroLede: "ทุกคนเริ่มที่ {bal} ด้วย EA ตัวเดียวกัน ใครกำไรสูงสุดตอนปิดตลาดวันสุดท้ายคือผู้ชนะ",
    startsOn: "เริ่ม", takes: "รับ",
    prizePool: "เงินรางวัลรวม", poolNote: "จ่ายเป็นเงินสดภายใน 3 วันหลังประกาศผล",
    balance: "Balance", sameForAll: "ต้องตั้งให้เหมือนกันทุกคน",
    equity: "Equity", floating: "ลอย",
    schedule: "ตารางการแข่งขัน", serverTime: "เวลาลาว (UTC+7)",
    phRegister: "เปิดรับลงทะเบียน", phRegisterNote: "ตรวจบัญชีและอนุมัติทีละคน",
    phStart: "เริ่มแข่ง", phStartNote: "ทุกคนเริ่มพร้อมกันตอนตลาดเปิด",
    phEnd: "จบการแข่งขัน", phEndNote: "ปิดตลาดวันทำการที่สิบ",
    phAnnounce: "ประกาศผล", phAnnounceNote: "หลังตรวจสอบผลเรียบร้อย",
    installTitle: "ติดตั้ง EA สำหรับการแข่งขัน", installLede: "ใช้เวลาราว 3 นาที ติดตั้งบนคอมหรือ VPS ก็ได้ และทำวันเสาร์อาทิตย์ได้ ไม่ต้องรอตลาดเปิด",
    afterApproval: "หลังได้รับการอนุมัติ",
    dl1: "ดาวน์โหลดและติดตั้ง", dl1Note: "วางคำสั่งนี้ใน PowerShell",
    dlCmdNote: "ถ้าเครื่องเปิดเป็น cmd ไม่ใช่ PowerShell (VPS ส่วนใหญ่เป็นแบบนี้) ให้ใช้คำสั่งนี้แทน",
    dlAfter: "ตัวติดตั้งจะวางไฟล์ EA ลงโฟลเดอร์ MT5 ให้เอง แล้วเปิด MetaTrader ขึ้นมา",
    web1: "เปิดสิทธิ์ WebRequest", webOnce: "ทำครั้งเดียวต่อเครื่อง",
    webWarn: "ถ้าไม่เปิดข้อนี้ EA จะเทรดได้ปกติ แต่ส่งผลขึ้นกระดานไม่ได้ และเราจะอนุมัติให้ไม่ได้",
    webA: "ใน MT5 กด Tools → Options → Expert Advisors",
    webB: "ติ๊ก Allow WebRequest for listed URL",
    webC: "เพิ่ม https://www.laoforextrader.com แล้วกด OK",
    run1: "ใส่รหัสผู้แข่ง",
    runA: "เปิดชาร์ต XAUUSDm ไทม์เฟรม M5",
    runB: "ลาก EA ลงชาร์ต แล้วใส่ ContestCode ที่ได้รับทาง WhatsApp",
    runC: "เปิดปุ่ม Algo Trading ให้เป็นสีเขียว",
    chk1: "เช็กว่าสำเร็จ", chkIn: "ภายใน 1 นาที",
    chkNote: "ถ้าขึ้น WebRequest blocked ให้กลับไปทำขั้นตอนที่ 2 ใหม่ · ถ้าขึ้น code not found แปลว่ารหัสผิด",
    copy: "คัดลอก",
    tagline: "เทรดบัญชีเดโมด้วย Semi EA ของเรา ใครกำไรสูงสุดคือผู้ชนะ",
    register: "ลงทะเบียน",
    registerOpen: "เปิดรับลงทะเบียน",
    registerClosed: "ปิดรับลงทะเบียนแล้ว",
    seatsLeft: "ที่นั่งเหลือ", seatsFull: "รอบนี้เต็มแล้ว",
    watchOnly: "ปิดรับลงทะเบียนแล้ว — กระดานด้านล่างยังอัปเดตสด ดูได้ทุกคน",
    nextRound: "รอบถัดไปจะเปิดรับเมื่อรอบนี้จบ",
    startsIn: "เริ่มในอีก", endsIn: "เหลืออีก", resultsIn: "ประกาศผลในอีก",
    live: "กำลังแข่ง", judging: "กำลังตรวจผล", finished: "จบแล้ว",
    prizes: "รางวัล", perks: "สิทธิพิเศษผู้สมัครก่อน", rules: "กติกา", leaderboard: "กระดานอันดับ",
    prizeTerms: "เงื่อนไขการรับรางวัลจากโบรกเกอร์",
    rank: "อันดับ", trader: "ผู้เข้าแข่งขัน", account: "บัญชี", lastSeen: "อัปเดตล่าสุด",
    noEntries: "ยังไม่มีใครบนกระดาน ตัวเลขแรกจะขึ้นเมื่อ EA เริ่มส่งข้อมูล",
    unverified: "ผลการแข่งขันจะถูกตรวจสอบอีกครั้ง",
    howTitle: "วิธีเข้าร่วม",
    how: [
      "เปิดบัญชี {broker} — ถ้ามีอยู่แล้วข้ามข้อนี้ได้เลย",
      "สร้างบัญชีเดโมประเภท Standard ใน MT5",
      "เติมเงินเดโมให้เท่ากับทุนเริ่มต้นในข้อกำหนดด้านล่าง ทุกคนเริ่มที่ตัวเลขเดียวกัน",
      "กรอกฟอร์มในหน้านี้ รับรหัสผู้แข่งทันที",
      "ติดตั้ง EA สำหรับการแข่งขัน ใส่รหัสผู้แข่งในช่องตั้งค่า แล้วเปิดทิ้งไว้ก่อนเวลาเริ่มแข่ง",
    ],
    myEntry: "การลงทะเบียนของคุณ", yourCode: "รหัสผู้แข่งของคุณ", copied: "คัดลอกแล้ว", applicant: "ข้อมูลผู้สมัคร",
    signInFirst: "เข้าสู่ระบบด้วย Google เพื่อลงทะเบียน",
    name: "ชื่อที่แสดงบนกระดาน", contact: "เบอร์ WhatsApp", country: "ประเทศ",
    countryPick: "เลือกประเทศของคุณ", avatar: "ไอคอนประจำตัวบนกระดาน", avatarHint: "ไม่บังคับ · ถ้าไม่เลือก ระบบจะเลือกให้ไม่ซ้ำใคร",
    contactHelp: "เราจะแจ้งผลอนุมัติและข่าวการแข่งขันทางนี้ · พิมพ์เบอร์พร้อม 20 เช่น 20 9xxxxxxx",
    intlNumber: "ไม่ใช่เบอร์ลาว?", laoNumber: "เบอร์ลาว",
    mtLogin: "เลขบัญชี MT5", mtServer: "เซิร์ฟเวอร์ MT5",
    investor: "รหัส investor ของ MT5 (อ่านอย่างเดียว)",
    investorHelp: "รหัส investor ใช้ดูบัญชีได้อย่างเดียว เทรดไม่ได้ ฝากถอนไม่ได้ เราใช้ตรวจบัญชีก่อนเริ่มแข่งและยืนยันผลตอนจบ · เก็บแบบเข้ารหัส ไม่แสดงบนเว็บ",
    pendingNote: "ขั้นต่อไปคือติดตั้ง EA แล้วใส่รหัสนี้ลงไป · เมื่อ EA ส่งข้อมูลเข้ามา เราจะตรวจบัญชีและยืนยันสิทธิ์ให้ทาง WhatsApp",
    installNow: "ติดตั้ง EA", perkYours: "คุณอยู่ในกลุ่มแรก · VPS ฟรีของคุณจะส่งให้ทาง WhatsApp",
    submit: "รับรหัสผู้แข่ง", submitting: "กำลังลงทะเบียน…",
    doneTitle: "ลงทะเบียนเรียบร้อย",
    doneBody: "เก็บรหัสนี้ไว้ ใส่ในช่องตั้งค่าของ EA สำหรับการแข่งขัน รหัสนี้คือสิ่งที่บอกกระดานว่าบัญชีนี้เป็นของคุณ",
    errAlready: "คุณลงทะเบียนรอบนี้ไปแล้ว",
    errLogin: "เลขบัญชี MT5 นี้มีคนลงทะเบียนแล้ว",
    errPhone: "เบอร์ WhatsApp นี้ลงทะเบียนรอบนี้ไปแล้ว · หนึ่งคนหนึ่งสิทธิ์",
    errClosed: "รอบนี้ปิดรับลงทะเบียนแล้ว",
    errFull: "รอบนี้เต็มแล้ว",
    errBlocked: "บัญชีนี้เข้าร่วมการแข่งขันไม่ได้ · ถ้าคิดว่าผิดพลาด ทักมาทาง WhatsApp ได้เลย",
    errGeneric: "เกิดข้อผิดพลาด ลองใหม่อีกครั้ง",
    earlyBirdYou: "คุณอยู่ในกลุ่มผู้สมัครกลุ่มแรก ได้สิทธิ์ VPS ฟรี",
    winners: "ผู้ชนะ", verified: "ตรวจแล้ว", spotsLeft: "สิทธิ์ที่เหลือ",
    openAccount: "เปิดบัญชี {broker}", requirements: "ข้อกำหนดการสมัคร",
    reqAccountReady: "มีบัญชีเดโม {broker} เปิดไว้พร้อมแล้ว",
    reqRunner: "มี VPS หรือคอมพิวเตอร์ที่เปิดรัน EA ได้ตลอด",
    agreeReady: "ผมมี VPS หรือคอมพิวเตอร์สำหรับรัน EA ตลอด 24 ชั่วโมงแล้ว",
    agreeHint: "EA ต้องรันต่อเนื่อง 24 ชั่วโมงตลอดการแข่งขัน ถ้าปิดเครื่องหรือปิด EA ข้อมูลจะหยุดส่ง และถ้าไม่มีข้อมูลเกิน 12 ชั่วโมง ชื่อของคุณจะไม่ติดอันดับจนกว่าจะกลับมาส่งใหม่",
    startingBalance: "ทุนเริ่มต้น",
    archive: "รอบที่ผ่านมา", viewRound: "ดูรอบนี้",
    historyTitle: "ประวัติการแข่งขัน", historyLede: "ทุกรอบที่จัดมา ผู้ชนะ และผู้สนับสนุนของรอบนั้น · ตัวเลขเป็นของผู้เข้าแข่งขันเอง ค้างไว้ตามที่ EA รายงานครั้งสุดท้าย", historyEmpty: "ยังไม่มีรอบที่จบ", sponsoredBy: "สนับสนุนโดย", sponsors: "ผู้สนับสนุน", usedThisRound: "สิ่งที่ใช้ในรอบนี้", liveNow: "อันดับสด", allRounds: "ทุกรอบ",
    days: "วัน", hours: "ชม.", minutes: "นาที", seconds: "วิ",
    waitingEa: "รอ EA ส่งข้อมูล", blown: "ล้างพอร์ต", flagged: "รอตรวจสอบ",
    notEligible: "ไม่มีสิทธิ์รับรางวัล", ddOver: "ดรอว์ดาวน์เกิน",
    fewTrades: "จำนวนไม้ไม่ถึงเกณฑ์", fewDays: "จำนวนวันเทรดไม่ถึงเกณฑ์",
    noUpdate: "ไม่อัปเดตมา", hoursShort: "ชม.", lastUpdate: "อัปเดตล่าสุด", hoursAgo: "ชม. ก่อน",
    avatarPhoto: "ใช้รูปโปรไฟล์ของฉัน",
    checkedByHand: "ตรวจบัญชีด้วยมือแล้ว",
    finalTitle: "ผลการแข่งขัน", roundClosed: "ปิดรอบแล้ว",
    finalLede: "จบการแข่งขันแล้ว ทุกบัญชีถูกเปิดเข้าไปตรวจด้วยมือก่อนขึ้นหน้านี้ — EA ที่หยุดส่งข้อมูลยังรายงานกำไรค้างไว้ได้อีกหลายวันหลังบัญชีล้างไปแล้ว",
    champion: "ชนะเลิศ", place2: "รองชนะเลิศ", place3: "อันดับ 3",
    vacant: "ไม่มีผู้รับรางวัล", vacantWhy: "ไม่มีผู้เข้าแข่งขันรายอื่นจบด้วยกำไร",
    finalStandings: "ตารางผลทั้งหมด", prizeLabel: "รางวัล",
    entered: "ผู้เข้าแข่งขัน", inProfit: "จบด้วยกำไร", wipedOut: "ล้างพอร์ต",
    thanksAll: "ขอบคุณผู้เข้าแข่งขันทุกคนที่ร่วมรอบนี้",
    ruleHead: "เกณฑ์การตัดสิน", ruleProfit: "ผู้ชนะคือคนที่กำไรมากที่สุด — เฉพาะในกลุ่มที่อยู่ในเกณฑ์ทั้งสองข้อ",
    ruleDd: "ดรอว์ดาวน์สูงสุดไม่เกิน", ruleMin: "และต้องเทรดอย่างน้อย",
    ruleDays: "วัน", ruleOrders: "ไม้",
    waPreview: "เราจะส่งข้อความไปที่",
    dlOr: "หรือดาวน์โหลดไฟล์เอง",
    dlManual: "ดาวน์โหลด EA",
    dlManualNote: "ใช้วิธีนี้ถ้าไม่อยากรันคำสั่ง · ใน MT5 กด File -> Open Data Folder -> MQL5 -> Experts แล้ววางไฟล์ลงไป จากนั้นคลิกขวาที่ Navigator แล้วกด Refresh",
    dlSize: "ขนาดไฟล์",
    meTitle: "ใบสมัครของคุณ", meBookmark: "บันทึกหน้านี้ไว้ รหัสของคุณอยู่ที่นี่เสมอ",
    meSeen: "EA ส่งข้อมูลล่าสุด", meNoSeen: "EA ของคุณยังไม่ส่งข้อมูลเข้ามา",
    meStatusPending: "รอ EA ของคุณส่งข้อมูล · เราจะอนุมัติทันทีที่ได้รับ",
    meStatusApproved: "อนุมัติแล้ว — คุณอยู่ในการแข่งขัน",
    meStatusFlagged: "อยู่ระหว่างตรวจสอบ — เราจะแจ้งทาง WhatsApp",
    meStatusBlown: "พอร์ตแตก — ชื่อยังอยู่บนกระดาน",
    meStatusDq: "ถูกตัดสิทธิ์",
    meStarts: "เริ่มแข่ง", meAccount: "บัญชี MT5",
    meSwitch: "สมัครไว้ด้วยบัญชี Google อื่นใช่ไหม",
    boardLocked: "กระดานจะเปิดเมื่อเริ่มการแข่งขัน",
    boardLockedNote: "ยังไม่มีใครเทรด จึงยังไม่มีอันดับให้ดู",
  },
  lo: {
    pageTitle: "ການແຂ່ງຂັນເທຣດບັນຊີເດໂມ",
    heroA: "ແຂ່ງຂັນເທຣດ Demo", heroGold: "ທອງຄຳ", heroB: "ດ້ວຍ TheRocket EA",
    heroLede: "ທຸກຄົນເລີ່ມທີ່ {bal} ດ້ວຍ EA ໂຕດຽວກັນ ໃຜກຳໄລສູງສຸດຕອນປິດຕະຫຼາດມື້ສຸດທ້າຍ ຄືຜູ້ຊະນະ",
    startsOn: "ເລີ່ມ", takes: "ຮັບ",
    prizePool: "ເງິນລາງວັນລວມ", poolNote: "ຈ່າຍເປັນເງິນສົດ ພາຍໃນ 3 ມື້ຫຼັງປະກາດຜົນ",
    balance: "Balance", sameForAll: "ຕ້ອງຕັ້ງໃຫ້ຄືກັນທຸກຄົນ",
    equity: "Equity", floating: "ລອຍ",
    schedule: "ຕາຕະລາງການແຂ່ງຂັນ", serverTime: "ເວລາລາວ (UTC+7)",
    phRegister: "ເປີດຮັບລົງທະບຽນ", phRegisterNote: "ກວດບັນຊີ ແລະ ອະນຸມັດເທື່ອລະຄົນ",
    phStart: "ເລີ່ມແຂ່ງ", phStartNote: "ທຸກຄົນເລີ່ມພ້ອມກັນຕອນຕະຫຼາດເປີດ",
    phEnd: "ຈົບການແຂ່ງຂັນ", phEndNote: "ປິດຕະຫຼາດມື້ທຳການທີ 10",
    phAnnounce: "ປະກາດຜົນ", phAnnounceNote: "ຫຼັງກວດສອບຜົນຮຽບຮ້ອຍ",
    installTitle: "ຕິດຕັ້ງ EA ສຳລັບການແຂ່ງຂັນ", installLede: "ໃຊ້ເວລາປະມານ 3 ນາທີ ຕິດຕັ້ງເທິງຄອມ ຫຼື VPS ກໍ່ໄດ້ ແລະ ເຮັດວັນເສົາອາທິດໄດ້ ບໍ່ຕ້ອງລໍຕະຫຼາດເປີດ",
    afterApproval: "ຫຼັງໄດ້ຮັບການອະນຸມັດ",
    dl1: "ດາວໂຫຼດ ແລະ ຕິດຕັ້ງ", dl1Note: "ວາງຄຳສັ່ງນີ້ໃນ PowerShell",
    dlCmdNote: "ຖ້າເຄື່ອງເປີດເປັນ cmd ບໍ່ແມ່ນ PowerShell (VPS ສ່ວນຫຼາຍເປັນແບບນີ້) ໃຫ້ໃຊ້ຄຳສັ່ງນີ້ແທນ",
    dlAfter: "ຕົວຕິດຕັ້ງຈະວາງໄຟລ໌ EA ລົງໂຟນເດີ MT5 ໃຫ້ເອງ ແລ້ວເປີດ MetaTrader ຂຶ້ນມາ",
    web1: "ເປີດສິດ WebRequest", webOnce: "ເຮັດເທື່ອດຽວຕໍ່ເຄື່ອງ",
    webWarn: "ຖ້າບໍ່ເປີດຂໍ້ນີ້ EA ຈະເທຣດໄດ້ປົກກະຕິ ແຕ່ສົ່ງຜົນຂຶ້ນກະດານບໍ່ໄດ້ ແລະ ພວກເຮົາຈະອະນຸມັດໃຫ້ບໍ່ໄດ້",
    webA: "ໃນ MT5 ກົດ Tools → Options → Expert Advisors",
    webB: "ຕິກ Allow WebRequest for listed URL",
    webC: "ເພີ່ມ https://www.laoforextrader.com ແລ້ວກົດ OK",
    run1: "ໃສ່ລະຫັດຜູ້ແຂ່ງ",
    runA: "ເປີດຊາດ XAUUSDm ທາມເຟຣມ M5",
    runB: "ລາກ EA ລົງຊາດ ແລ້ວໃສ່ ContestCode ທີ່ໄດ້ຮັບທາງ WhatsApp",
    runC: "ເປີດປຸ່ມ Algo Trading ໃຫ້ເປັນສີຂຽວ",
    chk1: "ເຊັກວ່າສຳເລັດ", chkIn: "ພາຍໃນ 1 ນາທີ",
    chkNote: "ຖ້າຂຶ້ນ WebRequest blocked ໃຫ້ກັບໄປເຮັດຂັ້ນຕອນທີ 2 ໃໝ່ · ຖ້າຂຶ້ນ code not found ແປວ່າລະຫັດຜິດ",
    copy: "ສຳເນົາ",
    tagline: "ເທຣດບັນຊີເດໂມດ້ວຍ Semi EA ຂອງພວກເຮົາ ໃຜກຳໄລສູງສຸດຄືຜູ້ຊະນະ",
    register: "ລົງທະບຽນ",
    registerOpen: "ເປີດຮັບລົງທະບຽນ",
    registerClosed: "ປິດຮັບລົງທະບຽນແລ້ວ",
    seatsLeft: "ບ່ອນນັ່ງເຫຼືອ", seatsFull: "ຮອບນີ້ເຕັມແລ້ວ",
    watchOnly: "ປິດຮັບລົງທະບຽນແລ້ວ — ກະດານຂ້າງລຸ່ມຍັງອັບເດດສົດ ເບິ່ງໄດ້ທຸກຄົນ",
    nextRound: "ຮອບຖັດໄປຈະເປີດຮັບເມື່ອຮອບນີ້ຈົບ",
    startsIn: "ເລີ່ມໃນອີກ", endsIn: "ເຫຼືອອີກ", resultsIn: "ປະກາດຜົນໃນອີກ",
    live: "ກຳລັງແຂ່ງ", judging: "ກຳລັງກວດຜົນ", finished: "ຈົບແລ້ວ",
    prizes: "ລາງວັນ", perks: "ສິດທິພິເສດຜູ້ສະໝັກກ່ອນ", rules: "ກະຕິກາ", leaderboard: "ກະດານອັນດັບ",
    prizeTerms: "ເງື່ອນໄຂການຮັບລາງວັນຈາກໂບຣກເກີ",
    rank: "ອັນດັບ", trader: "ຜູ້ເຂົ້າແຂ່ງຂັນ", account: "ບັນຊີ", lastSeen: "ອັບເດດລ່າສຸດ",
    noEntries: "ຍັງບໍ່ມີໃຜເທິງກະດານ ຕົວເລກທຳອິດຈະຂຶ້ນເມື່ອ EA ເລີ່ມສົ່ງຂໍ້ມູນ",
    unverified: "ຜົນການແຂ່ງຂັນຈະຖືກກວດສອບອີກຄັ້ງ",
    howTitle: "ວິທີເຂົ້າຮ່ວມ",
    how: [
      "ເປີດບັນຊີ {broker} — ຖ້າມີຢູ່ແລ້ວຂ້າມຂໍ້ນີ້ໄດ້ເລີຍ",
      "ສ້າງບັນຊີເດໂມປະເພດ Standard ໃນ MT5",
      "ເຕີມເງິນເດໂມໃຫ້ເທົ່າກັບທຶນເລີ່ມຕົ້ນໃນຂໍ້ກຳນົດຂ້າງລຸ່ມ ທຸກຄົນເລີ່ມທີ່ຕົວເລກດຽວກັນ",
      "ຕື່ມຟອມໃນໜ້ານີ້ ຮັບລະຫັດຜູ້ແຂ່ງທັນທີ",
      "ຕິດຕັ້ງ EA ສຳລັບການແຂ່ງຂັນ ໃສ່ລະຫັດຜູ້ແຂ່ງໃນຊ່ອງຕັ້ງຄ່າ ແລ້ວເປີດຖິ້ມໄວ້ກ່ອນເວລາເລີ່ມແຂ່ງ",
    ],
    myEntry: "ການລົງທະບຽນຂອງທ່ານ", yourCode: "ລະຫັດຜູ້ແຂ່ງຂອງທ່ານ", copied: "ສຳເນົາແລ້ວ", applicant: "ຂໍ້ມູນຜູ້ສະໝັກ",
    signInFirst: "ເຂົ້າສູ່ລະບົບດ້ວຍ Google ເພື່ອລົງທະບຽນ",
    name: "ຊື່ທີ່ສະແດງເທິງກະດານ", contact: "ເບີ WhatsApp", country: "ປະເທດ",
    countryPick: "ເລືອກປະເທດຂອງທ່ານ", avatar: "ໄອຄອນປະຈຳຕົວເທິງກະດານ", avatarHint: "ບໍ່ບັງຄັບ · ຖ້າບໍ່ເລືອກ ລະບົບຈະເລືອກໃຫ້ແບບບໍ່ຊ້ຳກັບໃຜ",
    contactHelp: "ພວກເຮົາຈະແຈ້ງຜົນອະນຸມັດ ແລະ ຂ່າວການແຂ່ງຂັນທາງນີ້ · ພິມເບີພ້ອມ 20 ເຊັ່ນ 20 9xxxxxxx",
    intlNumber: "ບໍ່ແມ່ນເບີລາວ?", laoNumber: "ເບີລາວ",
    mtLogin: "ເລກບັນຊີ MT5", mtServer: "ເຊີບເວີ MT5",
    investor: "ລະຫັດ investor ຂອງ MT5 (ອ່ານຢ່າງດຽວ)",
    investorHelp: "ລະຫັດ investor ໃຊ້ເບິ່ງບັນຊີໄດ້ຢ່າງດຽວ ເທຣດບໍ່ໄດ້ ຝາກຖອນບໍ່ໄດ້ · ພວກເຮົາໃຊ້ກວດບັນຊີກ່ອນເລີ່ມແຂ່ງ ແລະ ຢືນຢັນຜົນຕອນຈົບ · ເກັບແບບເຂົ້າລະຫັດ ບໍ່ສະແດງເທິງເວັບ",
    pendingNote: "ຂັ້ນຕໍ່ໄປຄືຕິດຕັ້ງ EA ແລ້ວໃສ່ລະຫັດນີ້ລົງໄປ · ເມື່ອ EA ສົ່ງຂໍ້ມູນເຂົ້າມາ ພວກເຮົາຈະກວດບັນຊີ ແລະ ຢືນຢັນສິດໃຫ້ທາງ WhatsApp",
    installNow: "ຕິດຕັ້ງ EA", perkYours: "ທ່ານຢູ່ໃນກຸ່ມທຳອິດ · VPS ຟຣີຂອງທ່ານຈະສົ່ງໃຫ້ທາງ WhatsApp",
    submit: "ຮັບລະຫັດຜູ້ແຂ່ງ", submitting: "ກຳລັງລົງທະບຽນ…",
    doneTitle: "ລົງທະບຽນຮຽບຮ້ອຍ",
    doneBody: "ເກັບລະຫັດນີ້ໄວ້ ໃສ່ໃນຊ່ອງຕັ້ງຄ່າຂອງ EA ສຳລັບການແຂ່ງຂັນ ລະຫັດນີ້ຄືສິ່ງທີ່ບອກກະດານວ່າບັນຊີນີ້ເປັນຂອງທ່ານ",
    errAlready: "ທ່ານລົງທະບຽນຮອບນີ້ໄປແລ້ວ",
    errLogin: "ເລກບັນຊີ MT5 ນີ້ມີຄົນລົງທະບຽນແລ້ວ",
    errPhone: "ເບີ WhatsApp ນີ້ລົງທະບຽນຮອບນີ້ໄປແລ້ວ · ໜຶ່ງຄົນໜຶ່ງສິດ",
    errClosed: "ຮອບນີ້ປິດຮັບລົງທະບຽນແລ້ວ",
    errFull: "ຮອບນີ້ເຕັມແລ້ວ",
    errBlocked: "ບັນຊີນີ້ເຂົ້າຮ່ວມການແຂ່ງຂັນບໍ່ໄດ້ · ຖ້າຄິດວ່າຜິດພາດ ທັກມາທາງ WhatsApp ໄດ້ເລີຍ",
    errGeneric: "ເກີດຂໍ້ຜິດພາດ ລອງໃໝ່ອີກຄັ້ງ",
    earlyBirdYou: "ທ່ານຢູ່ໃນກຸ່ມຜູ້ສະໝັກກຸ່ມທຳອິດ ໄດ້ສິດ VPS ຟຣີ",
    winners: "ຜູ້ຊະນະ", verified: "ກວດແລ້ວ", spotsLeft: "ສິດທິທີ່ເຫຼືອ",
    openAccount: "ເປີດບັນຊີ {broker}", requirements: "ຂໍ້ກຳນົດການສະໝັກ",
    reqAccountReady: "ມີບັນຊີເດໂມ {broker} ເປີດໄວ້ພ້ອມແລ້ວ",
    reqRunner: "ມີ VPS ຫຼື ຄອມພິວເຕີທີ່ເປີດແລ່ນ EA ໄດ້ຕະຫຼອດ",
    agreeReady: "ຂ້ອຍມີ VPS ຫຼື ຄອມພິວເຕີທີ່ເປີດແລ່ນ EA ໄດ້ຕະຫຼອດ 24 ຊົ່ວໂມງແລ້ວ",
    agreeHint: "EA ຕ້ອງແລ່ນຕໍ່ເນື່ອງ 24 ຊົ່ວໂມງຕະຫຼອດໄລຍະການແຂ່ງຂັນ ຖ້າປິດເຄື່ອງ ຫຼື ປິດ EA ຂໍ້ມູນຈະຢຸດສົ່ງ ແລະ ຖ້າບໍ່ມີຂໍ້ມູນເກີນ 12 ຊົ່ວໂມງ ຊື່ຂອງທ່ານຈະບໍ່ຕິດອັນດັບ ຈົນກວ່າຈະກັບມາສົ່ງຂໍ້ມູນໃໝ່",
    startingBalance: "ທຶນເລີ່ມຕົ້ນ",
    archive: "ຮອບທີ່ຜ່ານມາ", viewRound: "ເບິ່ງຮອບນີ້",
    historyTitle: "ປະຫວັດການແຂ່ງຂັນ", historyLede: "ທຸກຮອບທີ່ຈັດມາ ຜູ້ຊະນະ ແລະ ຜູ້ສະໜັບສະໜູນຂອງຮອບນັ້ນ · ຕົວເລກເປັນຂອງຜູ້ເຂົ້າແຂ່ງຂັນເອງ ຄ້າງໄວ້ຕາມທີ່ EA ລາຍງານຄັ້ງສຸດທ້າຍ", historyEmpty: "ຍັງບໍ່ມີຮອບທີ່ຈົບ", sponsoredBy: "ສະໜັບສະໜູນໂດຍ", sponsors: "ຜູ້ສະໜັບສະໜູນ", usedThisRound: "ສິ່ງທີ່ໃຊ້ໃນຮອບນີ້", liveNow: "ອັນດັບສົດ", allRounds: "ທຸກຮອບ",
    days: "ມື້", hours: "ຊມ.", minutes: "ນາທີ", seconds: "ວິ",
    waitingEa: "ລໍ EA ສົ່ງຂໍ້ມູນ", blown: "ລ້າງພອດ", flagged: "ລໍກວດສອບ",
    notEligible: "ບໍ່ມີສິດຮັບລາງວັນ", ddOver: "Drawdown ເກີນ",
    fewTrades: "ອໍເດີ້ບໍ່ຄົບເກນ", fewDays: "ວັນເທຣດບໍ່ຄົບເກນ",
    noUpdate: "ບໍ່ອັບເດດມາ", hoursShort: "ຊົ່ວໂມງ", lastUpdate: "ອັບເດດລ່າສຸດ", hoursAgo: "ຊົ່ວໂມງກ່ອນ",
    avatarPhoto: "ໃຊ້ຮູບໂປຣໄຟລ໌ຂອງຂ້ອຍ",
    checkedByHand: "ກວດບັນຊີດ້ວຍມືແລ້ວ",
    finalTitle: "ຜົນການແຂ່ງຂັນ", roundClosed: "ປິດຮອບແລ້ວ",
    finalLede: "ຈົບການແຂ່ງຂັນແລ້ວ ທຸກບັນຊີຖືກເປີດເຂົ້າໄປກວດດ້ວຍມືກ່ອນຂຶ້ນໜ້ານີ້ — EA ທີ່ຢຸດສົ່ງຂໍ້ມູນຍັງລາຍງານກຳໄລຄ້າງໄວ້ໄດ້ອີກຫຼາຍວັນຫຼັງບັນຊີລ້າງໄປແລ້ວ",
    champion: "ຊະນະເລີດ", place2: "ຮອງຊະນະເລີດ", place3: "ອັນດັບ 3",
    vacant: "ບໍ່ມີຜູ້ຮັບລາງວັນ", vacantWhy: "ບໍ່ມີຜູ້ເຂົ້າແຂ່ງຂັນຄົນອື່ນຈົບດ້ວຍກຳໄລ",
    finalStandings: "ຕາຕະລາງຜົນທັງໝົດ", prizeLabel: "ລາງວັນ",
    entered: "ຜູ້ເຂົ້າແຂ່ງຂັນ", inProfit: "ຈົບດ້ວຍກຳໄລ", wipedOut: "ລ້າງພອດ",
    thanksAll: "ຂອບໃຈຜູ້ເຂົ້າແຂ່ງຂັນທຸກຄົນທີ່ຮ່ວມຮອບນີ້",
    ruleHead: "ເກນຕັດສິນ", ruleProfit: "ຜູ້ຊະນະ = ກຳໄລສູງສຸດ — ສະເພາະຜູ້ທີ່ຢູ່ໃນເກນທັງສອງຂໍ້",
    ruleDd: "Drawdown ສູງສຸດບໍ່ເກີນ", ruleMin: "ແລະຕ້ອງເທຣດຢ່າງໜ້ອຍ",
    ruleDays: "ວັນ", ruleOrders: "ອໍເດີ້",
    waPreview: "ພວກເຮົາຈະສົ່ງຂໍ້ຄວາມໄປທີ່",
    dlOr: "ຫຼື ດາວໂຫຼດໄຟລ໌ເອງ",
    dlManual: "ດາວໂຫຼດ EA",
    dlManualNote: "ໃຊ້ວິທີນີ້ຖ້າບໍ່ຢາກພິມຄຳສັ່ງ · ໃນ MT5 ກົດ File -> Open Data Folder -> MQL5 -> Experts ແລ້ວວາງໄຟລ໌ລົງໄປ ຈາກນັ້ນຄລິກຂວາທີ່ Navigator ແລ້ວກົດ Refresh",
    dlSize: "ຂະໜາດໄຟລ໌",
    meTitle: "ໃບສະໝັກຂອງທ່ານ", meBookmark: "ບັນທຶກໜ້ານີ້ໄວ້ ລະຫັດຂອງທ່ານຢູ່ນີ້ສະເໝີ",
    meSeen: "EA ສົ່ງຂໍ້ມູນຫຼ້າສຸດ", meNoSeen: "EA ຂອງທ່ານຍັງບໍ່ທັນສົ່ງຂໍ້ມູນເຂົ້າມາ",
    meStatusPending: "ລໍຖ້າ EA ຂອງທ່ານສົ່ງຂໍ້ມູນ · ພວກເຮົາຈະອະນຸມັດທັນທີທີ່ໄດ້ຮັບ",
    meStatusApproved: "ອະນຸມັດແລ້ວ — ທ່ານຢູ່ໃນການແຂ່ງຂັນ",
    meStatusFlagged: "ກຳລັງກວດສອບ — ພວກເຮົາຈະແຈ້ງທາງ WhatsApp",
    meStatusBlown: "ບັນຊີແຕກ — ຊື່ຍັງຢູ່ເທິງກະດານ",
    meStatusDq: "ຖືກຕັດສິດ",
    meStarts: "ເລີ່ມແຂ່ງ", meAccount: "ບັນຊີ MT5",
    meSwitch: "ສະໝັກໄວ້ດ້ວຍບັນຊີ Google ອື່ນບໍ?",
    boardLocked: "ກະດານຈະເປີດເມື່ອເລີ່ມການແຂ່ງຂັນ",
    boardLockedNote: "ຍັງບໍ່ມີໃຜເທຣດ ຈຶ່ງຍັງບໍ່ມີອັນດັບໃຫ້ເບິ່ງ",
  },
}

export const DICT: Record<Lang, typeof PROSE.en & typeof TERMS> = {
  en: { ...PROSE.en, ...TERMS },
  th: { ...PROSE.th, ...TERMS },
  lo: { ...PROSE.lo, ...TERMS },
}
