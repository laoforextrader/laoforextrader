// The full review page for one broker, composed entirely from structured
// fields. No `body` is required: a doc with its facts filled in produces a
// page that reads as complete, and the Portable Text review — when there is
// one — slots in as one more section rather than being the whole page.

import Link from "next/link"
import Image from "next/image"
import type { Broker } from "@/types"
import {
  SCORE_ROWS,
  brokerAge,
  countryName,
  flagSrc,
  depositMethodsOf,
  faqOf,
  laoDepositState,
  LAO_DEPOSIT_OK,
  hasCryptoDeposit,
  licensesOf,
  minDepositLabel,
  registerHref,
  scoreWord,
  spreadLabel,
  goldSpreadLabel,
  newsLeverageLabel,
  textList,
} from "@/lib/broker"
import {
  ArrowIcon,
  CheckIcon,
  CrossIcon,
  Flag,
  MetaPill,
  NotRecorded,
  ScoreBars,
  Stars,
  btnOutline,
  btnCta,
} from "./BrokerBits"
import CountUp from "./CountUp"
import FaqAccordion from "./FaqAccordion"
import { formatDate } from "@/lib/utils"

const H2 = "m-0 text-[26px] font-bold leading-tight tracking-[-0.025em] text-bk-ink sm:text-[30px]"
const CARD = "rounded-bk border border-bk-line"

/**
 * How big a figure in the key-facts grid is allowed to be.
 *
 * The grid was built for figures — $0, 1:5000, 8 point — and 26px is right
 * for those: they are the reason the grid exists and they should be readable
 * at a glance. But the size was fixed, so a broker whose commission is a
 * sentence rather than a number got that sentence set at 26px, overflowing its
 * card and pushing the row to several times the height of its neighbours.
 *
 * Length decides instead. Figures keep the display size; a phrase drops to a
 * size a phrase is meant to be read at; prose drops again to body size. The
 * card stops being a billboard for text that was never a headline.
 */
function factSize(value: string): string {
  const n = value.length
  if (n <= 16) return "text-[17px] leading-tight sm:text-[22px] md:text-[26px]"
  if (n <= 34) return "text-[15px] leading-snug sm:text-[16px] md:text-[18px]"
  return "text-[13px] font-semibold leading-relaxed sm:text-[14px]"
}

export default function BrokerReview({
  broker,
  others,
}: {
  broker: Broker
  others: Broker[]
}) {
  const slug = broker.slug?.current ?? ""
  const rating = broker.rating ?? 0
  const logo = broker.logo?.asset?.url as string | undefined
  const register = registerHref(broker)
  const licenses = licensesOf(broker)
  const age = brokerAge(broker)
  const lao = laoDepositState(broker)
  const firstName = broker.name.split(" ")[0]

  const facts: { label: string; value: string | null }[] = [
    { label: "ຝາກຂັ້ນຕ່ຳ", value: minDepositLabel(broker) },
    { label: "Leverage ສູງສຸດ", value: broker.maxLeverage ?? null },
    //  ສອງຄູ່ ສອງໜ່ວຍ — EURUSD ເປັນ pip · ຄຳເປັນ point (ເຈົ້າຂອງກຳນົດ 2026-12-03)
    { label: "Spread EURUSD · Standard", value: spreadLabel(broker) },
    { label: "Spread XAUUSD · Standard", value: goldSpreadLabel(broker) },
    { label: "Leverage ຊ່ວງຂ່າວ", value: newsLeverageLabel(broker) },
    { label: "ຄ່າຄອມມິດຊັ່ນ", value: broker.commission ?? null },
    { label: "Platform", value: broker.platforms ?? null },
    //  false ຕ້ອງອ່ານວ່າ "ບໍ່ມີ" ບໍ່ແມ່ນ "ຍັງບໍ່ໄດ້ບັນທຶກ" — ເຈົ້າຂອງກວດທັງ 9 ລາຍແລ້ວ 4 ທັນວາ 2026
    //  ຕອນຄືນ null ແຖວນີ້ຂຶ້ນເປັນຊ່ອງຫວ່າງ ຈຶ່ງເບິ່ງຄືກັບວ່າພວກເຮົາບໍ່ຮູ້
    { label: "ບັນຊີ Swap-free", value: broker.swapFree ? "ມີ" : "ບໍ່ມີ" },
    { label: "ປີກໍ່ຕັ້ງ", value: broker.founded ? String(broker.founded) : null },
  ]

  const methods = depositMethodsOf(broker)
  const faq = faqOf(broker)
  const pros = textList(broker.pros)
  const cons = textList(broker.cons)
  const bestFor = textList(broker.bestFor)
  const notFor = textList(broker.notFor)

  //  ຜູ້ດູແລຝັ່ງລາວ: ຮູບ QR ແລະ ລິ້ງ ຕ່າງກໍເປັນທາງເຂົ້າຂອງໃຜຄົນໜຶ່ງ
  //  ຈຶ່ງບໍ່ບັງຄັບໃຫ້ມີຄົບທັງສອງ. ຊື່ຊ່ອງທາງປະຫວ່າງໄວ້ = LINE
  const supportQrSrc: string | undefined = broker.supportQr?.asset?.url
  const supportQrUrl = broker.supportQrUrl?.trim() || undefined
  const supportLabel = broker.supportQrLabel?.trim() || "LINE"

  const scoreRows = SCORE_ROWS.map((r) => ({
    label: r.label,
    value: broker.ratingBreakdown?.[r.key],
  }))

  return (
    <div className="min-h-screen bg-bk-page">
      {/* ── sticky CTA ──────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 border-b border-bk-line bg-bk-page/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1100px] items-center gap-3 px-4 py-2.5 sm:gap-4 sm:px-6">
          {logo && (
            <Image
              src={logo}
              alt={broker.name}
              width={40}
              height={40}
              data-no-dim
              className="shrink-0 rounded-bk border border-bk-line object-cover"
              style={{ width: 40, height: 40 }}
            />
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-base font-bold leading-snug tracking-[-0.02em] text-bk-ink">
              {broker.name}
            </span>
            <span className="truncate text-sm text-bk-muted">
              {rating.toFixed(1)}
              {minDepositLabel(broker) ? ` · ຝາກຂັ້ນຕ່ຳ ${minDepositLabel(broker)}` : ""}
            </span>
          </span>
          {register && (
            <a
              href={register}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={`${btnCta} shrink-0 px-4 text-sm sm:px-6 sm:text-[15px]`}
            >
              ເປີດບັນຊີ
            </a>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-[1100px] px-4 pb-16 pt-8 sm:px-6">
        <nav aria-label="ເສັ້ນທາງ" className="mb-6 text-[15px] text-bk-muted">
          <Link href="/broker" className="-my-2 inline-block py-2 text-bk-muted underline">
            ໂບຣກເກີ
          </Link>
          <span className="mx-2">›</span>
          <span className="text-bk-ink">{broker.name}</span>
        </nav>

        {/* ── head ──────────────────────────────────────────────────────── */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-5">
          {logo && (
            <Image
              src={logo}
              alt={broker.name}
              width={96}
              height={96}
              data-no-dim
              className="shrink-0 rounded-bk border border-bk-line object-cover"
              style={{ width: 80, height: 80 }}
            />
          )}
          {broker.websiteLabel && register && (
            <a
              href={register}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={`${btnOutline} hidden text-sm sm:inline-flex`}
            >
              ເຂົ້າເວັບ {firstName}
            </a>
          )}
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          {broker.rank && (
            <MetaPill>
              <CheckIcon />
              ອັນດັບ {broker.rank} ຂອງພວກເຮົາ
            </MetaPill>
          )}
          {broker.reviewedAt && <MetaPill>ອັບເດດ {formatDate(broker.reviewedAt)}</MetaPill>}
          <MetaPill>ທົດສອບດ້ວຍບັນຊີຈິງ</MetaPill>
        </div>

        <h1 className="m-0 text-[32px] font-bold leading-[1.12] tracking-[-0.03em] text-bk-ink sm:text-[44px] lg:text-[48px]">
          ລີວິວ {broker.name}
        </h1>

        {broker.excerpt && (
          <p className="mt-4 max-w-[720px] text-[17px] leading-[1.75] text-bk-muted">
            {broker.excerpt}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Stars rating={rating} size={22} animate />
          <span className="font-mono text-[17px] font-bold text-bk-ink">{rating.toFixed(1)} / 5</span>
          <span className="text-[15px] text-bk-muted">{scoreWord(rating)}</span>
        </div>

        {register && (
          <div className="mt-7 flex justify-center">
            <a
              href={register}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={`${btnCta} w-full sm:w-auto`}
            >
              ເປີດບັນຊີ {broker.name}
              <ArrowIcon size={16} />
            </a>
          </div>
        )}

        {/* ── score ─────────────────────────────────────────────────────── */}
        <section className="mt-12">
          <div className={CARD}>
            <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
              <div>
                <div className="font-mono text-[64px] font-bold leading-[0.95] tracking-[-0.05em] text-bk-ink sm:text-[84px]">
                  <CountUp to={rating} />
                </div>
                <div className="mt-2 text-[22px] font-bold leading-snug tracking-[-0.02em] text-bk-ink">
                  {scoreWord(rating)}
                </div>
                <div className="mt-4">
                  <Stars rating={rating} size={24} />
                </div>
                <div className="mt-4 text-sm leading-normal text-bk-muted">
                  ຄະແນນຈາກການທົດສອບ 5 ດ້ານ
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <ScoreBars rows={scoreRows} />
              </div>
            </div>
          </div>
        </section>

        {/* ── key facts ─────────────────────────────────────────────────── */}
        <section className="mt-12">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className={H2}>ຂໍ້ມູນຫຼັກ</h2>
            <span className="flex items-center gap-2 text-sm text-bk-muted">
              <span className="inline-block h-3.5 w-6 rounded border border-dashed border-bk-dash" />
              ຊ່ອງເສັ້ນຂີດ = ຍັງບໍ່ທັນໄດ້ເຕີມຂໍ້ມູນ
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {facts.map((f) => (
              <div
                key={f.label}
                className={`rounded-bk border px-3.5 py-3 sm:p-5 ${
                  f.value ? "border-bk-line" : "border-dashed border-bk-line"
                }`}
              >
                <div className="mb-1.5 text-[13px] leading-normal text-bk-muted sm:mb-2 sm:text-sm">
                  {f.label}
                </div>
                {f.value ? (
                  <div
                    className={`font-mono font-bold tracking-[-0.03em] text-bk-ink ${factSize(f.value)}`}
                  >
                    {f.value}
                  </div>
                ) : (
                  <NotRecorded />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── company ───────────────────────────────────────────────────── */}
        <section className="mt-12">
          <h2 className={`${H2} mb-4`}>ຂໍ້ມູນບໍລິສັດ</h2>
          <dl className={`${CARD} m-0 divide-y divide-bk-line`}>
            <CompanyRow label="ພູມິພາກທີ່ຈົດທະບຽນ">
              {broker.registeredIn ? (
                <span className="flex items-center gap-2.5">
                  <Flag src={flagSrc(broker.registeredIn)} alt="" w={26} h={19} />
                  <span className="font-semibold text-bk-ink">
                    {countryName(broker.registeredIn)}
                    {broker.registeredCity ? ` · ${broker.registeredCity}` : ""}
                  </span>
                </span>
              ) : (
                <NotRecorded />
              )}
            </CompanyRow>

            <CompanyRow label="ເປີດໃຫ້ບໍລິການມາ">
              {broker.founded ? (
                <span className="font-semibold text-bk-ink">
                  {broker.founded}
                  {age !== null ? ` — ${age} ປີ` : ""}
                </span>
              ) : (
                <NotRecorded />
              )}
            </CompanyRow>

            <CompanyRow label="ເບີໂທຕິດຕໍ່">
              {broker.phone ? (
                <a href={`tel:${broker.phone.replace(/\s/g, "")}`} className="font-semibold text-accent underline">
                  {broker.phone}
                </a>
              ) : (
                <NotRecorded />
              )}
            </CompanyRow>

            <CompanyRow label="ອີເມວ">
              {broker.email ? (
                <a href={`mailto:${broker.email}`} className="break-all font-semibold text-accent underline">
                  {broker.email}
                </a>
              ) : (
                <NotRecorded />
              )}
            </CompanyRow>

            <CompanyRow label="ເວັບໄຊທ໌ຫຼັກ">
              {broker.websiteLabel && register ? (
                <span className="flex flex-wrap items-center justify-end gap-2">
                  <a
                    href={register}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="font-semibold text-accent underline"
                  >
                    {broker.websiteLabel}
                  </a>
                  {/* Said plainly: the destination is the same site, our link
                      just carries a referral tag. Hiding that is what costs
                      a review site its readers. */}
                  <span className="text-[13px] text-bk-muted">ລິ້ງແນະນຳຂອງພວກເຮົາ</span>
                </span>
              ) : (
                <NotRecorded />
              )}
            </CompanyRow>
          </dl>
        </section>

        {/* ── Lao support channel ───────────────────────────────────────── */}
        {/* A broker's international phone number is of little use to a Lao
            reader; the person who actually answers them sits on LINE. The
            QR and the link are two halves of one thing: on a desktop the QR
            is scanned with a phone, and on a phone — where most of this
            site is read — the QR is useless and the link is the only way
            through. Either one alone renders; neither means no section. */}
        {(supportQrUrl || supportQrSrc) && (
          <section className="mt-12">
            <h2 className={`${H2} mb-4`}>ຊ່ອງທາງຕິດຕໍ່ຜູ້ດູແລ</h2>
            <div className={`${CARD} flex flex-col items-center gap-5 sm:flex-row sm:items-center`}>
              {supportQrSrc && (
                <Image
                  src={supportQrSrc}
                  alt={broker.supportQr?.alt || `QR ${supportLabel} ${broker.name}`}
                  width={148}
                  height={148}
                  data-no-dim
                  /* White plate, always: a QR inverted by dark mode does not
                     scan, so this is one of the places a literal wins. */
                  className="shrink-0 rounded-bk border border-bk-line bg-white p-2"
                />
              )}
              <div className="min-w-0 text-center sm:text-left">
                <div className="text-[17px] font-bold text-bk-ink">
                  {supportLabel}
                </div>
                <p className="mt-1.5 text-[15px] leading-relaxed text-bk-muted">
                  {supportQrSrc
                    ? "ສະແກນ QR ດ້ວຍມືຖື ຫຼື ກົດປຸ່ມລຸ່ມນີ້ຖ້າກຳລັງອ່ານຈາກມືຖືຢູ່ແລ້ວ."
                    : "ກົດປຸ່ມລຸ່ມນີ້ເພື່ອຕິດຕໍ່ຜູ້ດູແລ."}
                </p>
                {supportQrUrl && (
                  <a
                    href={supportQrUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-[48px] items-center justify-center rounded-bk bg-accent px-5 text-[15px] font-bold text-white"
                  >
                    ເປີດ {supportLabel}
                  </a>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ── verdict ───────────────────────────────────────────────────── */}
        {(bestFor.length > 0 || notFor.length > 0) && (
          <section className="mt-12 grid gap-4 md:grid-cols-2">
            {bestFor.length > 0 && (
              <VerdictCard title="ເໝາະກັບໃຜ" tone="good" items={bestFor} />
            )}
            {notFor.length > 0 && (
              <VerdictCard title="ບໍ່ເໝາະກັບໃຜ" tone="bad" items={notFor} />
            )}
          </section>
        )}

        {/* ── pros / cons ───────────────────────────────────────────── */}
        {/* One card, not two. Two bordered cards with 32px of padding each
            cost ~80px of pure chrome on a phone and said nothing extra. */}
        {(pros.length > 0 || cons.length > 0) && (
          <section className={`mt-12 ${CARD} p-5 sm:p-8`}>
            <div className="grid gap-7 md:grid-cols-2 md:gap-10">
              {pros.length > 0 && (
                <div>
                  <h2 className="m-0 mb-4 flex items-center gap-2.5 text-lg font-bold leading-snug tracking-[-0.02em] text-bk-ink">
                    <span className="text-ok-ink dark:text-ok">
                      <CheckIcon size={19} />
                    </span>
                    ຂໍ້ດີ
                  </h2>
                  <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
                    {pros.map((p) => (
                      <li key={p} className="flex items-start gap-2.5">
                        <span className="mt-[9px] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-ok" />
                        <span className="text-[15px] leading-[1.6] text-bk-ink">{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {cons.length > 0 && (
                <div className="border-t border-bk-line pt-7 md:border-l md:border-t-0 md:pl-10 md:pt-0">
                  <h2 className="m-0 mb-4 flex items-center gap-2.5 text-lg font-bold leading-snug tracking-[-0.02em] text-bk-ink">
                    <span className="text-bad-ink dark:text-bad">
                      <CrossIcon size={19} />
                    </span>
                    ຂໍ້ເສຍ
                  </h2>
                  <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
                    {cons.map((c) => (
                      <li key={c} className="flex items-start gap-2.5">
                        <span className="mt-[9px] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                        <span className="text-[15px] leading-[1.6] text-bk-ink">{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ── licences ──────────────────────────────────────────────── */}
        {/* One bordered box of rows, not three cards. A licence is three
            short facts; a card each turned 9 lines into half a screen. */}
        <section className="mt-12">
          <h2 className={`${H2} mb-2`}>ໃບອະນຸຍາດ ແລະ ຄວາມປອດໄພ</h2>
          <p className="mb-4 text-[15px] leading-relaxed text-bk-muted">
            ເລກໃບອະນຸຍາດກວດສອບໄດ້ຈາກເວັບຂອງຜູ້ກຳກັບດູແລໂດຍກົງ
          </p>
          {licenses.length === 0 ? (
            <div className={`${CARD} p-5 text-[15px] text-bk-muted`}>ຍັງບໍ່ໄດ້ບັນທຶກໃບອະນຸຍາດ</div>
          ) : (
            <ul className={`m-0 list-none divide-y divide-bk-line overflow-hidden p-0 ${CARD}`}>
              {licenses.map((l, i) => (
                <li
                  key={`${l.regulator}-${i}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:px-5 sm:py-4"
                >
                  {l.flag && (
                    <Image
                      src={l.flag}
                      alt={l.country ?? ""}
                      width={26}
                      height={19}
                      data-no-dim
                      className="shrink-0 rounded-[3px] border border-bk-line object-cover"
                      style={{ width: 26, height: 19 }}
                    />
                  )}
                  <span className="font-mono text-base font-bold tracking-[-0.02em] text-bk-ink">
                    {l.regulator}
                  </span>
                  {l.country && <span className="text-sm text-bk-muted">{l.country}</span>}

                  <span className="ml-auto shrink-0">
                    {l.licenseNo ? (
                      <span className="inline-block rounded-bk border border-bk-line px-2.5 py-1 font-mono text-[13px] font-semibold text-bk-ink">
                        {l.licenseNo}
                      </span>
                    ) : (
                      <NotRecorded />
                    )}
                  </span>

                  {(l.entity || l.isRepresentative) && (
                    <span className="w-full text-[13px] leading-relaxed">
                      {l.isRepresentative ? (
                        // The distinction most directories quietly drop:
                        // being someone's authorised representative is not
                        // holding the licence.
                        <span className="font-semibold text-warn-ink dark:text-warn">
                          ເປັນພຽງຜູ້ຕາງໜ້າທີ່ໄດ້ຮັບອະນຸຍາດ ບໍ່ແມ່ນຜູ້ຖືໃບອະນຸຍາດເອງ
                        </span>
                      ) : (
                        <span className="text-bk-muted">{l.entity}</span>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── deposit ───────────────────────────────────────────────────── */}
        {/* Always rendered. This was gated on methods.length and vanished
            whenever the field was empty — silently hiding the one subject a
            Lao reader came for, and hiding it from whoever fills the doc too. */}
        <section className="mt-12">
          <h2 className={`${H2} mb-2`}>ການຝາກ-ຖອນເງິນ ສຳລັບຄົນລາວ</h2>
          {/* Same rule as the broker rows: when there is no Lao bank route,
              say what the reader CAN do instead of stopping at what they
              cannot. Amber, not green — crypto is a different errand from a
              bank transfer — and only when the broker actually takes it. */}
          <p
            className={`mb-4 text-[15px] leading-relaxed ${
              LAO_DEPOSIT_OK[lao]
                ? "font-semibold text-ok-ink dark:text-ok"
                : hasCryptoDeposit(broker)
                  ? "font-semibold text-warn-ink dark:text-warn"
                  : "text-bk-muted"
            }`}
          >
            {lao === "full"
              ? "ຝາກ-ຖອນຜ່ານທະນາຄານລາວເປັນເງິນກີບໄດ້"
              : lao === "partial"
                ? "ຝາກ-ຖອນຜ່ານທະນາຄານລາວໄດ້ ແຕ່ເປັນສະກຸນ USD"
                : hasCryptoDeposit(broker)
                  ? "ຝາກ-ຖອນຜ່ານ crypto currency (USDT) ໄດ້ — ບໍ່ຜ່ານທະນາຄານລາວໂດຍກົງ"
                  : "ຍັງບໍ່ຮອງຮັບການຝາກ-ຖອນຜ່ານທະນາຄານລາວໂດຍກົງ"}
          </p>

          {/*  ຂັ້ນຕ່ຳຂອງບັນຊີລາວ — ຕົວເລກທີ່ເຈົ້າຂອງຢືນຢັນ 4 ທັນວາ 2026.
              ໂບຣກປ່ຽນໄດ້ ຈຶ່ງບໍ່ແຂງເປັນໂຕເລກໃນໂຄດ ແຕ່ອ່ານຈາກເອກະສານ. */}
          {(broker.laoMinDeposit || broker.laoMinWithdraw || broker.laoFee) && (
            <ul className={`m-0 mb-4 list-none divide-y divide-bk-line overflow-hidden p-0 ${CARD}`}>
              {[
                { l: "ຝາກຂັ້ນຕ່ຳ ຜ່ານທະນາຄານລາວ", v: broker.laoMinDeposit },
                { l: "ຖອນຂັ້ນຕ່ຳ ຜ່ານທະນາຄານລາວ", v: broker.laoMinWithdraw },
                { l: "ຄ່າທຳນຽມ", v: broker.laoFee },
              ]
                .filter((r) => r.v)
                .map((r) => (
                  <li
                    key={r.l}
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3 sm:px-5"
                  >
                    <span className="text-[13px] text-bk-muted">{r.l}</span>
                    <span className="text-[15px] font-semibold text-bk-ink">{r.v}</span>
                  </li>
                ))}
            </ul>
          )}

          {methods.length === 0 ? (
            <div className={`${CARD} border-dashed p-5 text-[15px] leading-relaxed text-bk-muted`}>
              ຍັງບໍ່ໄດ້ບັນທຶກຊ່ອງທາງຝາກ-ຖອນຂອງໂບຣກນີ້ — ພວກເຮົາກຳລັງທົດສອບ ແລະ ຈະເຕີມໃສ່ເມື່ອຢືນຢັນແລ້ວ
            </div>
          ) : (
            <ul className={`m-0 list-none divide-y divide-bk-line overflow-hidden p-0 ${CARD}`}>
              {methods.map((m, i) => (
                <li key={`${m.name}-${i}`} className="px-4 py-3.5 sm:px-5 sm:py-4">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="text-[15px] font-semibold text-bk-ink">{m.name ?? "—"}</span>
                    {m.currency && (
                      <span className="font-mono text-[13px] text-bk-muted">{m.currency}</span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-bk-muted">
                    <span>ຄ່າທຳນຽມ</span>
                    {m.fee ? (
                      <span className="font-semibold text-bk-ink">{m.fee}</span>
                    ) : (
                      <NotRecorded />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── how to open ──────────────────────────────────────────── */}
        {/* The number sits on the title's line. As a stacked badge it pushed
            every step to three lines and the four of them to half a screen. */}
        <section className="mt-12">
          <div className={`${CARD} p-5 sm:p-8`}>
            <h2 className={`${H2} mb-5`}>ເປີດບັນຊີ {broker.name} ແນວໃດ</h2>
            <ol className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {[
                { t: "ກົດລິ້ງສະໝັກ", d: `ເປີດໜ້າສະໝັກຂອງ ${broker.name} ຈາກລິ້ງໃນໜ້ານີ້` },
                { t: "ຢືນຢັນຕົວຕົນ", d: "ອັບໂຫຼດບັດປະຈຳຕົວ ຫຼື ໜັງສືຜ່ານແດນ ແລະ ເອກະສານທີ່ຢູ່" },
                {
                  t: "ຝາກເງິນ",
                  d: minDepositLabel(broker)
                    ? `ຝາກຂັ້ນຕ່ຳ ${minDepositLabel(broker)} ຜ່ານຊ່ອງທາງທີ່ທ່ານສະດວກ`
                    : "ຝາກເງິນຜ່ານຊ່ອງທາງທີ່ທ່ານສະດວກ",
                },
                { t: "ເລີ່ມເທຣດ", d: "ດາວໂຫຼດແພລດຟອມ ແລ້ວເຂົ້າສູ່ລະບົບດ້ວຍເລກບັນຊີ" },
              ].map((s2, i) => (
                <li key={s2.t}>
                  <div className="mb-1.5 flex items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-bk-ink font-mono text-[13px] font-semibold text-bk-page">
                      {i + 1}
                    </span>
                    <span className="text-[16px] font-bold leading-snug tracking-[-0.015em] text-bk-ink">
                      {s2.t}
                    </span>
                  </div>
                  <div className="pl-[34px] text-sm leading-[1.65] text-bk-muted">{s2.d}</div>
                </li>
              ))}
            </ol>
            {register && (
              <div className="mt-7 flex justify-center">
                <a
                  href={register}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className={`${btnCta} w-full sm:w-auto`}
                >
                  ເປີດບັນຊີ {broker.name} ດຽວນີ້
                  <ArrowIcon size={16} />
                </a>
              </div>
            )}
          </div>
        </section>

        {/* ── faq ───────────────────────────────────────────────────────── */}
        {faq.length > 0 && (
          <section className="mt-12">
            <h2 className={`${H2} mb-4`}>ຄຳຖາມທີ່ພົບເລື້ອຍ</h2>
            <FaqAccordion items={faq} />
          </section>
        )}

        {/* ── versus ────────────────────────────────────────────────────── */}
        {others.length > 0 && (
          <section className="mt-12">
            <h2 className={`${H2} mb-4`}>ທຽບ {broker.name} ກັບໂບຣກອື່ນ</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((o) => (
                <Link
                  key={o._id}
                  href={`/broker/compare/${slug}-vs-${o.slug?.current}`}
                  className={`${CARD} flex items-center gap-3 p-5 no-underline transition-colors hover:border-bk-ink`}
                >
                  {logo && (
                    <Image src={logo} alt="" width={34} height={34} data-no-dim className="shrink-0 rounded-bk border border-bk-line object-cover" style={{ width: 34, height: 34 }} />
                  )}
                  <span className="text-sm text-bk-muted">vs</span>
                  {o.logo?.asset?.url && (
                    <Image src={o.logo.asset.url} alt="" width={34} height={34} data-no-dim className="shrink-0 rounded-bk border border-bk-line object-cover" style={{ width: 34, height: 34 }} />
                  )}
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-bk-ink">
                    {firstName} ທຽບກັບ {o.name}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-10 border-t border-bk-line pt-6">
          <p className="m-0 text-sm leading-[1.75] text-bk-muted">
            ພວກເຮົາໄດ້ຮັບຄ່າຕອບແທນເມື່ອທ່ານເປີດບັນຊີຜ່ານລິ້ງນີ້ ແຕ່ຄະແນນມາຈາກການທົດສອບຈິງ ·
            ການລົງທຶນມີຄວາມສ່ຽງ ທ່ານອາດສູນເສຍເງິນທຶນ
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── helpers ─────────────────────────────────────────────────────────────── */

function CompanyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6 sm:py-5">
      <dt className="text-[15px] leading-normal text-bk-muted">{label}</dt>
      <dd className="m-0 text-right text-base leading-normal">{children}</dd>
    </div>
  )
}

function VerdictCard({
  title,
  tone,
  items,
}: {
  title: string
  tone: "good" | "bad"
  items: string[]
}) {
  return (
    <div className={`${CARD} p-5 sm:p-8`}>
      <div className="mb-4 flex items-center gap-3">
        <span className={tone === "good" ? "text-ok-ink dark:text-ok" : "text-bad-ink dark:text-bad"}>
          {tone === "good" ? <CheckIcon size={22} /> : <CrossIcon size={22} />}
        </span>
        <h2 className="m-0 text-xl font-bold leading-snug tracking-[-0.02em] text-bk-ink">{title}</h2>
      </div>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {items.map((t) => (
          <li key={t} className="flex items-start gap-3">
            <span
              className={`mt-2.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                tone === "good" ? "bg-ok" : "bg-bad"
              }`}
            />
            <span className="text-[15px] leading-[1.7] text-bk-ink">{t}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
