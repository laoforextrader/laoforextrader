//  The round names its broker as free text ("OEXN", "Exness"); the CTA cards
//  are keyed by slug. One table, so a round opened on a broker we have a card
//  for gets that card, and one opened on a broker we do not simply shows the
//  house broker rather than crashing the page.
//
//  Falling back to Exness is deliberate and kept visible here: if a round
//  ever shows the wrong sign-up card, this is the line to read.
const CARDS: Record<string, string> = {
  oexn: "broker-oexn",
  exness: "broker-exness",
  xm: "broker-xm",
  "xm global": "broker-xm",
  markets4you: "broker-markets4you",
  vantage: "broker-vantage",
  "vantage markets": "broker-vantage",
  interstellar: "broker-interstellar",
  "interstellar group": "broker-interstellar",
  iux: "broker-iux",
}

export function brokerCta(name?: string): string {
  const k = (name ?? "").trim().toLowerCase()
  return CARDS[k] ?? "broker-exness"
}
