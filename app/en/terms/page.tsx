import type { Metadata } from "next";
import { EnglishPolicy } from "../EnglishPolicy";
import { formatYen, MEMORY_FILM_PRICING, MEMORY_VIDEO_PRICING } from "../../lib/pricing";

export const metadata: Metadata = { title: "Terms of Service", alternates: { canonical: "/en/terms", languages: { ja: "/terms", en: "/en/terms" } } };

export default function EnglishTerms() {
  return <EnglishPolicy title="Terms of Service">
    <section><h2>1. The service</h2>
      <p>WAN MEMORY creates made-to-order moving storybooks in a watercolor and gouache style based on your dog’s photographs and stories. Five five-second scenes and the opening, page turns and ending make a film of about 40 seconds. The Video Plan costs ¥{formatYen(MEMORY_VIDEO_PRICING.price)} including tax and includes the finished MP4. The Storybook + Website Plan costs ¥{formatYen(MEMORY_FILM_PRICING.price)} including tax and adds five illustrated pages, a dedicated website and album, a mini character and eight LINE stickers. Both plans include a review of the new artwork and story before animation.</p>
    </section>
    <section><h2>2. Requests and contracts</h2>
      <p>Submitting your request is free. Choose a plan when applying. You can change it while the request is a draft. After submission, contact us through your studio to discuss changes. After reviewing your materials, we confirm the plan, scope, price, estimated delivery date, payment method and cancellation terms in your studio. The contract begins when you agree to the details and complete card payment. Video production starts after payment is confirmed.</p>
      <p>You can edit photographs and story text until the materials review is approved. After approval, we can reopen edits for an individual order. While editing is open, you can add or remove photos and edit your text at any payment or production stage. We review the updated materials again.</p>
    </section>
    <section><h2>3. Materials you submit</h2>
      <p>You must have permission to use all submitted photos, videos and audio, and obtain necessary consent from anyone depicted. A parent or guardian must consent for a minor. Do not submit unlawful materials or materials that infringe third-party rights.</p>
    </section>
    <section><h2>4. AI-assisted artwork and your final approval</h2>
      <p>AI-assisted illustrations may vary in your dog’s face, coat, body, clothes, leash or surroundings. They may depict angles, movements or locations that the source photographs do not show. Exact likeness and documentary accuracy are not guaranteed. You review the illustrations and story captions before we animate them. We aim for a recognizable character within the work and make adjustments within the stated revision allowance. We remove all people from the final work and recreate the surroundings. Reconstructing areas that are obscured in the photo may produce imperfect results. After you view the preview, resolve any open revisions and approve the video, we proceed to delivery. The approved version and time are recorded on your order.</p>
    </section>
    <section><h2>5. Revisions, cancellations and refunds</h2>
      <p>Your plan includes revisions to two illustrated scenes or their story text before animation and one additional video scene at preview. Each request to revise a scene uses one allowance, including repeated changes to the same scene. Changes to correct our errors or to meet agreed requirements do not count toward that allowance.</p>
      <p>There is no cancellation charge before the contract and payment are complete. If you cancel after payment but before production begins, we issue a full refund. After production starts, we deduct costs already incurred, including external service costs, according to progress. After approval and delivery of the finished video, refunds are available only when we are at fault. Contact us by studio message or email about cancellations and refunds.</p>
    </section>
    <section><h2>6. Data and sharing</h2>
      <p>We do not use your photos or stories to train our own AI models, advertise or publish them in a portfolio. We may use external generative AI and video services in production under their terms. We explain the use and record your consent before processing. The Video Plan MP4 is available to download from your studio. A dedicated site on the Website Plan becomes available at delivery to anyone with its URL. Share it only with people you trust.</p>
      <p>The Website Plan lets you add personal photos after delivery. There is no fixed number of photos, subject to fair use measures of 20 MB per file, 50 per upload, 50 in 24 hours and around 5 GB per order. If you reach a limit, we will review your storage use with you.</p>
      <p>LINE stickers are made for Website Plan orders only after separate consent in your studio. WAN MEMORY registers and manages the set on LINE Creators Market and retains the proceeds. Anyone with the link can view or buy an unlisted set. You purchase the stickers separately from LINE STORE to use them. You may ask us to stop sales, but previously purchased stickers remain available to those customers. Custom text, individual revisions and remakes are excluded.</p>
    </section>
    <section><h2>7. Prohibited conduct and delays</h2>
      <p>Unauthorized access, interference with the service and infringement of third-party rights are prohibited. We will promptly explain delays caused by issues outside our reasonable control, such as connectivity problems or external service outages.</p>
    </section>
    <section><h2>8. Changes and governing law</h2>
      <p>We may update these terms and will announce material changes on the website. Japanese law governs these terms.</p>
      <p>Current order terms version: 2026-11-19-video-plan-v1.</p>
    </section>
  </EnglishPolicy>;
}
