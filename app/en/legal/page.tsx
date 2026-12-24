import type { Metadata } from "next";
import { EnglishPolicy } from "../EnglishPolicy";
import { formatYen, MEMORY_FILM_PRICING, MEMORY_VIDEO_PRICING } from "../../lib/pricing";
import { BUSINESS_NAME, SUPPORT_EMAIL } from "../../lib/site";

export const metadata: Metadata = { title: "Sales and Cancellation Terms", alternates: { canonical: "/en/legal", languages: { ja: "/legal", en: "/en/legal" } } };

const salesTerms = [
  ["Trade name", BUSINESS_NAME],
  ["Seller’s and representative’s names, address and phone number", "Please email us at the address below. We will provide these details promptly by email before you decide whether to order."],
  ["Contact", SUPPORT_EMAIL],
  ["Service", "A made-to-order moving storybook of about 40 seconds, based on five memories and photos. Review two story concepts, then the illustrations and story text before animation. The Website Plan adds five illustrated pages, a dedicated website with an album, a mini character and eight LINE stickers."],
  ["Price", `Video Plan: ¥${formatYen(MEMORY_VIDEO_PRICING.price)}. Storybook + Website Plan: ¥${formatYen(MEMORY_FILM_PRICING.price)}. Prices include tax. Both plans include edits to two illustrated scenes and one video scene. Each revision uses one scene allowance, except corrections to our errors. Any additional work and charges are disclosed for your approval. The dedicated website has no set expiration or monthly fee. LINE STORE purchases are separate.`],
  ["Other costs", "You pay any internet or connection costs. Additional charges, if any, are disclosed before the contract."],
  ["How to apply", "Choose a plan and send photos and memories through the online form. You can switch plans in a draft or ask us in your studio after submitting. We confirm the price, schedule and payment method in your studio. Submitting a request is free. Photos and story text are editable until approval or when your director reopens editing. Updated materials are reviewed again."],
  ["Availability", "We may pause new requests depending on production capacity."],
  ["Payment", "Card payment is handled by Stripe. Available brands are shown at checkout. Pay before production starts, after reviewing the confirmed price, scope, delivery date and cancellation terms. The price is confirmed when payment is completed."],
  ["Delivery", "Usually 3–5 days after materials, contract and payment are confirmed. Download the MP4 in your studio. The Website Plan also receives a dedicated site. Timing may vary with reviews and revisions. We share the updated estimate before contracting or through your studio."],
  ["Cancellation and refunds", "There is no charge before the contract and payment are complete. Cancel after payment and before production starts for a full refund. After production starts, we deduct production and external service costs incurred so far. After approval and delivery of the finished film, refunds are available only when we are at fault. Contact the studio or email to cancel."],
  ["Problems with delivery", "If the work differs from the agreed specification or cannot be viewed because of our error, we review and redo or correct it. If we cannot resolve the issue, we will discuss options, including a refund."],
  ["Playback requirements", "Use the latest Safari, Chrome or Edge. Playback quality may vary with your device and connection."],
];

export default function EnglishSalesTerms() {
  return <EnglishPolicy title="Sales and Cancellation Terms">
    <dl className="legal-table">
      {salesTerms.map(([label, detail]) => <div key={label}>
        <dt>{label}</dt>
        <dd>{label === "Contact" ? <a href={`mailto:${SUPPORT_EMAIL}`}>{detail}</a> : detail}</dd>
      </div>)}
    </dl>
    <aside className="info-note"><strong>Review before paying</strong><p>Your studio shows the final price, scope, estimated delivery date and cancellation terms before you continue to card payment.</p></aside>
    <p className="info-updated">Sales terms updated December 24, 2026.</p>
  </EnglishPolicy>;
}
