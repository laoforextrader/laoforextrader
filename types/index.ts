export interface Article {
  _id: string
  title: string
  slug: { current: string }
  excerpt?: string
  category: string
  publishedAt: string
  readTime?: number
  featured?: boolean
  views?: number
  coverImage?: any
  body?: any[]
  author?: { name: string; slug?: { current: string } }
  adsBanner?: {
    show: boolean
    html: string
    position: 'middle' | 'bottom' | 'both'
  }
  ctas?: Array<{
    _key?: string
    type?:
      | 'ea-sgride'
      | 'ea-megihgedge'
      | 'ea-abs'
      | 'broker-xm'
      | 'broker-exness'
      | 'broker-markets4you'
      | 'broker-vantage'
      | 'broker-interstellar'
      | 'broker-iux'
      | 'broker-aims'
  }>
  featuredQuiz?: {
    _id: string
    title: string
    slug: string
    level: 'basic' | 'intermediate' | 'advanced'
    requiresLogin: boolean
    totalQuestions: number
    icon: string
  }
  quizPosition?: 'inline' | 'sidebar' | 'both'
}

export interface Broker {
  _id: string
  name: string
  slug?: { current: string }
  rank?: number
  rating?: number
  logo?: any
  minDeposit?: string
  maxLeverage?: string
  laoDeposit?: boolean
  pros?: string[]
  cons?: string[]
  affiliateUrl?: string
  registerUrl?: string
  badge?: {
    text: string
    color: string
    show: boolean
  }

  // ── Review-directory fields (see sanity/schemas/broker.ts) ───────────────
  // Everything here is optional on purpose: a broker doc filled in halfway
  // must still render, with the gaps shown as gaps rather than guessed at.
  minDepositUsd?: number
  spreadFrom?: number
  //  ເພີ່ມ 2026-12-03/04 — Spread ວັດຈາກບັນຊີ Standard ເທົ່ານັ້ນ
  //  ສອງຄູ່ນັບເປັນ point ທັງຄູ່ (ເຈົ້າຂອງກຳນົດ 4 ທັນວາ 2026)
  //  spreadFrom = EURUSD · spreadGoldPoint = XAUUSD
  spreadGoldPoint?: number
  //  ລົດ Leverage ຊ່ວງຂ່າວ — ລົດທຸກລາຍ ຍົກເວັ້ນ OEXN (ເຈົ້າຂອງກຳນົດ 2026-12-04)
  newsLeverageCut?: boolean
  laoMinDeposit?: string
  laoMinWithdraw?: string
  laoFee?: string
  spreadNote?: string
  commission?: string
  swapFree?: boolean
  depositMethods?: BrokerDepositMethod[]
  licenses?: BrokerLicense[]
  registeredIn?: string
  registeredCity?: string
  founded?: number
  phone?: string
  email?: string
  websiteLabel?: string
  //  ຊ່ອງຕິດຕໍ່ຜູ້ດູແລຝັ່ງລາວ — QR ຕ້ອງມາຄູ່ກັບລິ້ງ ເພາະຄົນອ່ານຈາກມືຖື
  //  ສະແກນ QR ທີ່ຢູ່ເທິງຈໍດຽວກັນບໍ່ໄດ້
  supportQr?: any
  supportQrLabel?: string
  supportQrUrl?: string
  bestFor?: string[]
  notFor?: string[]
  verdict?: string
  reviewedAt?: string
  faq?: { q?: string; a?: string }[]
  excerpt?: string
  website?: string
  platforms?: string
  regulation?: string
  regulators?: string[]
  ratingBreakdown?: BrokerRatingBreakdown
  body?: unknown[]
}

export interface BrokerLicense {
  regulator?: string
  country?: string
  licenseNo?: string
  entity?: string
  isRepresentative?: boolean
}

export interface BrokerDepositMethod {
  name?: string
  currency?: string
  fee?: string
}

export interface BrokerRatingBreakdown {
  stability?: number
  deposit?: number
  spread?: number
  support?: number
  promotion?: number
}

export interface MarketPrice {
  pair: string
  price: number
  change: number
  changePct: number
  changePercent?: number
  high?: number
  low?: number
}

export interface Comment {
  _id: string
  name: string
  content: string
  createdAt: string
  approved?: boolean
}

export interface Lesson {
  _id: string
  title: string
  slug: { current: string }
  readTime?: number
  order?: number
  body?: any[]
}

export interface QuizChoice {
  a: string
  b: string
  c: string
}

export interface QuizQuestion {
  _key: string
  question: string
  choices: QuizChoice
  correctAnswer: 'a' | 'b' | 'c'
}

export interface Quiz {
  _id: string
  title: string
  slug: string
  level: 'basic' | 'intermediate' | 'advanced'
  requiresLogin: boolean
  order: number
  icon: string
  color: string
  totalQuestions: number
  questions: QuizQuestion[]
}

export interface QuizSummary {
  _id: string
  title: string
  slug: string
  level: 'basic' | 'intermediate' | 'advanced'
  requiresLogin: boolean
  totalQuestions: number
  icon: string
}

export interface EAStats {
  _id: string
  eaId: string
  title: string
  updateMode: 'off' | 'daily' | 'realtime'
  account?: string
  server?: string
  broker?: string
  currency?: string
  balance?: number
  equity?: number
  startBalance?: number
  totalDeposits?: number
  totalWithdrawals?: number
  profitTotal?: number
  profitTotalPct?: number
  monthlyReturns?: Array<{ _key?: string; month: string; profitPct: number }>
  dailyReturns?: Array<{ _key?: string; date: string; profitPct: number }>
  lastUpdate?: string
}

/** One summarised broker-industry story — see sanity/schemas/brokerNews.ts */
export interface BrokerNewsEntry {
  _key?: string
  id: string
  title: string
  summary: string
  category?: string
  brokers?: string[]
  source?: string
  sourceName?: string
  sourceTitle?: string
  imageUrl?: string
  pubDate?: string
}

export interface BrokerNewsDoc {
  date: string
  items?: BrokerNewsEntry[]
}

/** One summarised market story from the daily pipeline's hotNews[]. */
export interface HotNewsEntry {
  _key?: string
  id: string
  title: string
  summary?: string
  imageUrl?: string
  pubDate?: string
}
