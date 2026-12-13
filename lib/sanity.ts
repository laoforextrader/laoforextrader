import { createClient } from "@sanity/client"
import imageUrlBuilder from "@sanity/image-url"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "f8cr9afb"
const dataset   = process.env.NEXT_PUBLIC_SANITY_DATASET   ?? "production"

//  Public reads go through Sanity's CDN. It is a different quota from the
//  one the EA traffic spends — four times larger and a tenth of the price
//  per request — and these pages are articles and broker pages that change
//  a few times a day. Anything that must be current (the contest board, the
//  admin screen, every EA route) uses sanityWrite instead, which does not.
export const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion: "2025-04-25",
  useCdn:     true,
  // Server-only. Next inlines nothing but NEXT_PUBLIC_* into the browser
  // bundle, so the one client component that imports this file
  // (BrokerSection, for urlFor) sees `undefined` here — the token never
  // ships to the client. Required once the dataset is private; a no-op
  // while it is still public.
  token:      process.env.SANITY_API_READ_TOKEN ?? process.env.SANITY_API_TOKEN,
})

const builder = imageUrlBuilder(sanityClient)
export function urlFor(source: any) {
  return builder.image(source)
}

export const QUERIES = {
  latestArticles: (limit = 10) => `
    *[_type == "article"] | order(publishedAt desc) [0...${limit}] {
      _id, title, slug, excerpt, category, publishedAt, readTime, featured,
      coverImage, author->{ name, slug }
    }
  `,
  allActiveEAs: `
    *[_type == "eaStats" && updateMode != "off"] | order(coalesce(profitTotalPct, 0) desc) {
      _id, eaId, title, updateMode,
      account, server, broker, currency,
      balance, equity, startBalance,
      totalDeposits, totalWithdrawals, profitTotal, profitTotalPct,
      monthlyReturns[] { _key, month, profitPct },
      dailyReturns[] { _key, date, profitPct },
      lastUpdate
    }
  `,
  eaStatsByEaId: (eaId: string) => `
    *[_type == "eaStats" && eaId == "${eaId}"][0] {
      _id, eaId, title, updateMode,
      account, server, broker, currency,
      balance, equity, startBalance,
      totalDeposits, totalWithdrawals, profitTotal, profitTotalPct,
      monthlyReturns[] { _key, month, profitPct },
      dailyReturns[] { _key, date, profitPct },
      lastUpdate
    }
  `,
  popularArticles: (limit = 6) => `
    *[_type == "article" && category != "broker"]
      | order(coalesce(views, 0) desc, publishedAt desc) [0...${limit}] {
        _id, title, slug, excerpt, category, publishedAt, readTime, views,
        coverImage { asset->{ url } }
      }
  `,
  featuredArticle: `*[_type == "article" && featured == true] | order(publishedAt desc) [0] {
    _id, title, slug, excerpt, category, publishedAt, readTime, coverImage, author->{ name, slug }
  }`,
  articlesByCategory: (category: string, limit = 20) => `
    *[_type == "article" && category == "${category}"] | order(publishedAt desc) [0...${limit}] {
      _id, title, slug, excerpt, category, publishedAt, readTime, coverImage, author->{ name, slug }
    }
  `,
  articleBySlug: (slug: string) => `
    *[_type == "article" && slug.current == "${slug}"] [0] {
      _id, title, slug, excerpt, category, publishedAt, readTime, coverImage, body, author->{ name, slug },
      adsBanner { show, html, position },
      ctas[] { _key, type },
      featuredQuiz->{ _id, title, slug, level, requiresLogin, totalQuestions, icon },
      quizPosition
    }
  `,
  allQuizzes: `*[_type == "quiz"] | order(coalesce(order, 999) asc) {
    _id, title, slug, level, requiresLogin, order, icon, color, totalQuestions
  }`,
  quizBySlug: (slug: string) => `
    *[_type == "quiz" && (slug == "${slug}" || slug.current == "${slug}")] [0] {
      _id, title, slug, level, requiresLogin, order, icon, color, totalQuestions,
      questions[] {
        _key, question,
        choices { a, b, c },
        correctAnswer
      }
    }
  `,
  latestByCategory: `{
    "featured": coalesce(
      *[_type == "article" && featured == true]
        | order(coalesce(publishedAt, _updatedAt) desc) [0] {
          _id, title, slug, excerpt, category, publishedAt, readTime,
          coverImage { asset->{ url } }
        },
      *[_type == "article" && category != "broker"]
        | order(publishedAt desc) [0] {
          _id, title, slug, excerpt, category, publishedAt, readTime,
          coverImage { asset->{ url } }
        }
    ),
    "education": *[_type == "article" && category == "education"]
      | order(publishedAt desc) [0] {
        _id, title, slug, excerpt, category, publishedAt, readTime,
        coverImage { asset->{ url } }
      },
    "ea-tools": *[_type == "article" && category == "ea-tools"]
      | order(publishedAt desc) [0] {
        _id, title, slug, excerpt, category, publishedAt, readTime,
        coverImage { asset->{ url } }
      },
    "analysis": *[_type == "article" && category == "analysis"]
      | order(publishedAt desc) [0] {
        _id, title, slug, excerpt, category, publishedAt, readTime,
        coverImage { asset->{ url } }
      },
    "news": *[_type == "article" && category == "news"]
      | order(publishedAt desc) [0] {
        _id, title, slug, excerpt, category, publishedAt, readTime,
        coverImage { asset->{ url } }
      }
  }`,
  // The [0...6] slice this used to carry silently hid every broker past the
  // sixth, so adding a seventh made it vanish from the site with no error.
  // The homepage asks for the count it wants; the directory asks for all.
  featuredBrokers: (limit = 6) =>
    `*[_type == "broker"] | order(coalesce(rank, 999) asc, rating desc) [0...${limit}] {
    _id, name, slug, rank, rating, ratingBreakdown, verdict,
    minDeposit, minDepositUsd, maxLeverage, spreadFrom, spreadGoldPoint, newsLeverageCut, spreadNote, commission,
    swapFree, laoDeposit, laoMinDeposit, laoMinWithdraw, laoFee, platforms,
    licenses[]{ regulator, country, licenseNo, entity, isRepresentative },
    depositMethods[]{ name, currency, fee },
    registeredIn, registeredCity, founded, phone, email, websiteLabel, website,
    bestFor, notFor, reviewedAt, pros, cons, regulation, regulators, excerpt,
    faq[]{ q, a },
    affiliateUrl, registerUrl,
    logo { asset->{ url }, alt, hotspot, crop },
    badge { text, color, show }
  }`,
  // Just enough of every broker to (a) decide which one a news story is about
  // and (b) render the one card that wins. Deliberately leaner than
  // allBrokers: this runs on every news page, and the licences, FAQ, pros and
  // cons that the directory needs would be fetched and thrown away.
  brokerMentionIndex: `*[_type == "broker"] | order(coalesce(rank, 999) asc, rating desc) {
    _id, name, slug, rank, rating,
    minDeposit, minDepositUsd, maxLeverage, laoDeposit, verdict,
    spreadFrom, spreadGoldPoint, newsLeverageCut, spreadNote, regulation, regulators,
    licenses[]{ regulator, country, licenseNo, entity, isRepresentative },
    depositMethods[]{ name, currency },
    affiliateUrl, registerUrl, website,
    logo { asset->{ url }, alt }
  }`,
  allBrokers: `*[_type == "broker"] | order(coalesce(rank, 999) asc, rating desc) {
    _id, name, slug, rank, rating, ratingBreakdown, verdict,
    minDeposit, minDepositUsd, maxLeverage, spreadFrom, spreadGoldPoint, newsLeverageCut, spreadNote, commission,
    swapFree, laoDeposit, laoMinDeposit, laoMinWithdraw, laoFee, platforms,
    licenses[]{ regulator, country, licenseNo, entity, isRepresentative },
    depositMethods[]{ name, currency, fee },
    registeredIn, registeredCity, founded, phone, email, websiteLabel, website,
    bestFor, notFor, reviewedAt, pros, cons, regulation, regulators, excerpt,
    faq[]{ q, a },
    affiliateUrl, registerUrl,
    logo { asset->{ url }, alt, hotspot, crop },
    badge { text, color, show }
  }`,
  brokerBySlug: (slug: string) => `
    *[_type == "broker" && slug.current == "${slug}"] [0] {
    _id, name, slug, rank, rating, ratingBreakdown, verdict,
    minDeposit, minDepositUsd, maxLeverage, spreadFrom, spreadGoldPoint, newsLeverageCut, spreadNote, commission,
    swapFree, laoDeposit, laoMinDeposit, laoMinWithdraw, laoFee, platforms,
    licenses[]{ regulator, country, licenseNo, entity, isRepresentative },
    depositMethods[]{ name, currency, fee },
    registeredIn, registeredCity, founded, phone, email, websiteLabel, website,
    supportQr { asset->{ url }, alt }, supportQrLabel, supportQrUrl,
    bestFor, notFor, reviewedAt, pros, cons, regulation, regulators, excerpt,
    faq[]{ q, a },
    affiliateUrl, registerUrl,
    logo { asset->{ url }, alt, hotspot, crop },
    badge { text, color, show },
      body
    }
  `,
  // Everything the compare page needs for two brokers at once.
  brokersBySlugs: (a: string, b: string) => `
    *[_type == "broker" && slug.current in ["${a}", "${b}"]] {
    _id, name, slug, rank, rating, ratingBreakdown, verdict,
    minDeposit, minDepositUsd, maxLeverage, spreadFrom, spreadGoldPoint, newsLeverageCut, spreadNote, commission,
    swapFree, laoDeposit, laoMinDeposit, laoMinWithdraw, laoFee, platforms,
    licenses[]{ regulator, country, licenseNo, entity, isRepresentative },
    depositMethods[]{ name, currency, fee },
    registeredIn, registeredCity, founded, phone, email, websiteLabel, website,
    bestFor, notFor, reviewedAt, pros, cons, regulation, regulators, excerpt,
    faq[]{ q, a },
    affiliateUrl, registerUrl,
    logo { asset->{ url }, alt, hotspot, crop },
    badge { text, color, show }
    }
  `,
  // Newest broker-news doc, whatever its date. Same shape as
  // latestDailyUpdate and for the same reason: when a day's run fails, the
  // section keeps showing the last good set rather than emptying out.
  // Only a completed run is eligible — a stage-1 doc has rawNews but no
  // Lao items yet, and serving it would blank the section mid-pipeline.
  latestBrokerNews: `*[_type == "brokerNews" && pipelineComplete == true] | order(date desc)[0] {
    date,
    items[]{ _key, id, title, summary, category, brokers, source, sourceName, sourceTitle, imageUrl, pubDate }
  }`,
  /** One broker-news item plus the date of the doc holding it. */
  brokerNewsByItemId: `*[_type == "brokerNews" && $id in items[].id] | order(date desc)[0] {
    date,
    "item": items[id == $id][0]{
      id, title, summary, category, brokers, source, sourceName, sourceTitle, imageUrl, pubDate
    }
  }`,
  latestDailyUpdate: `*[_type == "dailyUpdate"] | order(date desc) [0] {
    _id, date, dailySummary,
    topEvents[]{ _key, id, nameLao, nameEn, currency, country, time, timeISO, impact, forecast, previous, description, analysis, tradingGuidance },
    calendarHighlights[]{ _key, name, time, impact, description },
    hotNews[]{ _key, id, title, summary, detail, source, sourceTitle, imageUrl, pubDate },
    technical[]{ _key, symbol, trend, bias, support, resistance, analysis },
    rawCalendar[]{ _key, event, time, impact, forecast, previous, actual, country },
    hasHighImpact, lineMessage, createdAt
  }`,
  dailyUpdateByDate: (date: string) => `
    *[_type == "dailyUpdate" && date == "${date}"][0] {
      _id, date, dailySummary,
      topEvents[]{ _key, id, nameLao, nameEn, currency, country, time, timeISO, impact, forecast, previous, description, analysis, tradingGuidance },
      calendarHighlights[]{ _key, name, time, impact, description },
      hotNews[]{ _key, id, title, summary, detail, source, sourceTitle, imageUrl, pubDate },
      technical[]{ _key, symbol, trend, bias, support, resistance, analysis },
      rawCalendar[]{ _key, event, time, impact, forecast, previous, actual, country },
      hasHighImpact, lineMessage, createdAt
    }
  `,
  // Find which dailyUpdate contains a given event id (id is "<date>-<slug>")
  dailyUpdateByEventId: (id: string) => `
    *[_type == "dailyUpdate" && $id in topEvents[].id][0] {
      _id, date,
      "event": topEvents[id == $id][0],
      technical[]{ symbol, trend, bias, support, resistance, analysis }
    }
  `,
  dailyUpdateByHotNewsId: (id: string) => `
    *[_type == "dailyUpdate" && $id in hotNews[].id][0] {
      _id, date,
      "item": hotNews[id == $id][0]
    }
  `,
}
