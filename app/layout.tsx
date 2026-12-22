import type { Metadata } from "next"
import "./globals.css"
import { Navbar } from "@/components/layout/Navbar"
import { SeasonalDecor } from "@/components/seasonal/SeasonalDecor"
import { Footer } from "@/components/layout/Footer"
import { MarketTicker } from "@/components/market/MarketTicker"
import SessionProviderWrapper from "@/components/providers/SessionProviderWrapper"
import ChatWidgetLoader from "@/components/chat/ChatWidgetLoader"
import { OptInSync } from "@/components/newsletter/OptInSync"
import { GoogleAnalytics } from "@next/third-parties/google"
import { JsonLd, organizationLd, websiteLd } from "@/lib/structuredData"
import ThemeScript from "@/components/theme/ThemeScript"
import LangProvider from "@/components/i18n/LangProvider"
import AutoTranslate from "@/components/i18n/AutoTranslate"

export const metadata: Metadata = {
  metadataBase: new URL("https://www.laoforextrader.com"),
  title: { default: "LaoForexTrader — ແຫຼ່ງຂໍ້ມູນການເທຣດ #1 ສຳລັບຄົນລາວ", template: "%s | LaoForexTrader" },
  description: "ລີວິວ Broker, ຄວາມຮູ້ການເທຣດ, ວິເຄາະຕະຫຼາດ ສຳລັບ Trader ລາວ",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website",
    siteName: "LaoForexTrader",
    locale: "lo_LA",
    url: "https://www.laoforextrader.com",
    title: "LaoForexTrader — ແຫຼ່ງຂໍ້ມູນການເທຣດ #1 ສຳລັບຄົນລາວ",
    description: "ລີວິວ Broker, ຄວາມຮູ້ການເທຣດ, ວິເຄາະຕະຫຼາດ ສຳລັບ Trader ລາວ",
    images: [{ url: "/og/_default.png", width: 1200, height: 630, type: "image/png" }],
  },
  facebook: {
    appId: '1949886389746807',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="lo" suppressHydrationWarning>
      <head>
        <ThemeScript />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Lao:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
        <JsonLd data={[organizationLd(), websiteLd()]} />
      </head>
      <body style={{
        background: "var(--bg)",
        color: "var(--fg)",
        fontFamily: "'Noto Sans Lao', sans-serif",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}>
        {/*  Language wraps everything, including the bar: the picker
             lives up there and the footer reads the same choice.
             Lao is rendered on the server and swapped after mount —
             see components/i18n/LangProvider for why that is the deal
             we took in exchange for keeping one URL per page. */}
        <LangProvider>
        <SessionProviderWrapper>
          <SeasonalDecor />
          <Navbar />
          <MarketTicker />
          <main style={{ flex: 1, color: "var(--fg)" }}>{children}</main>
          <Footer />
          <ChatWidgetLoader />
          {/* Turns the login checkbox into real consent once the session lands */}
          <OptInSync />
          {/* The Lao the dictionary does not cover — articles, headings,
              card copy — translated after render for a Thai or English
              reader, and nothing at all for a Lao one. */}
          <AutoTranslate />
        </SessionProviderWrapper>
        </LangProvider>
      </body>
      {process.env.NEXT_PUBLIC_GA_ID && (
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
      )}
    </html>
  )
}
