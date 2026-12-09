import type { Metadata } from "next";
import { EnglishPolicy } from "../EnglishPolicy";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/en/privacy", languages: { ja: "/privacy", en: "/en/privacy" } } };

export default function EnglishPrivacy() {
  return <EnglishPolicy title="Privacy Policy">
    <section><h2>1. Information we collect</h2><p>We collect names, email addresses, details about your dog, orders, payment status, messages, photos, videos, audio and technical access information needed to provide the service.</p></section>
    <section><h2>2. Why we use it</h2><p>We use this information to verify identity, receive orders, make videos and websites, communicate, process payments, provide support, prevent misuse, improve quality and keep required records. We do not include order answers or filenames in advertising analytics.</p></section>
    <section><h2>3. External AI and other providers</h2>
      <p>We may send photos, clips, your dog’s features and production instructions to external AI services to make the video, website character or LINE stickers. For sticker orders, we send images and necessary registration information to LINE Creators Market. External providers also handle storage, email and payment. We limit what is sent to what is needed and record the time and version of your consent for each order before processing.</p>
      <p>WAN MEMORY does not use your photos or memories for training our own models, advertising or portfolio publication. External processing is subject to the providers’ terms, and we obtain your consent before processing.</p>
      <p>Stripe receives card numbers and security codes directly. WAN MEMORY does not store them. We retain payment results, amounts and transaction identifiers needed for order management and legal records.</p>
    </section>
    <section><h2>4. Photos with people</h2><p>People are removed from the finished illustrations and video, including faces, bodies, limbs, clothing, silhouettes and shadows. We recreate the background using details visible in the source photo. Where a person covers your dog or a large area needs reconstruction, the result may look imperfect. Original photos can still be sent to external providers for processing. Submit photos with people only with their permission, or a parent or guardian’s permission in the case of a minor. We record the confirmation date and version for rights and photo handling.</p></section>
    <section><h2>5. Security</h2><p>We use encrypted connections, private storage, time-limited links, access restrictions and action logs. Dedicated websites are excluded from search results but can be opened by anyone with the URL. Share the URL only with people you trust.</p></section>
    <section><h2>6. Retention and deletion</h2><p>We retain information as needed for production and delivery and as required by law. Unsubmitted requests expire after seven days and uploaded photos and written memories are automatically removed. After verifying a deletion request, we delete the relevant data except for the minimum necessary accounting, transaction and consent records. Backup removal can take time.</p></section>
    <section><h2>7. Access, correction and deletion</h2><p>Contact us or send a message in your studio to request access, correction, suspension of processing or deletion. We verify your identity before responding.</p></section>
    <section><h2>8. Cookies and analytics</h2><p>We may use cookies for sign-in, security, analytics and improvement. Google Analytics collects technical data such as pages viewed, referral source, device type and interactions. Microsoft Clarity uses interaction data and replays on selected public information and sample pages. Admin pages, forms, studios, customer websites and chats are excluded from Clarity recording. We do not send names, email addresses, dog photos, stories, messages or order numbers to analytics.</p></section>
    <section><h2>9. Updates</h2><p>We update this policy as laws or services change and announce important changes on the website. Current privacy consent version: 2026-07-27. Photo handling notice: 2026-07-25-photo-people-v2.</p></section>
  </EnglishPolicy>;
}
