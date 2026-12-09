import type { Metadata } from "next";
import Link from "next/link";
import { CustomerLanguageLink } from "../components/CustomerLanguageLink";
import { APPLICATIONS_OPEN, SUPPORT_EMAIL } from "../lib/site";
import { formatYen, MEMORY_FILM_PRICING, MEMORY_VIDEO_PRICING } from "../lib/pricing";
import styles from "./EnglishHome.module.css";

const title = "A moving storybook starring your dog";
const description = `Turn five memories of your dog into a watercolor storybook film. Download your finished video for ¥${formatYen(MEMORY_VIDEO_PRICING.price)}, tax included.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/en", languages: { ja: "/", en: "/en" } },
  openGraph: { title, description, url: "/en", locale: "en_US", images: ["/works/nico.jpg"] },
};

export default function EnglishHome() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className="brand" href="/en"><span className="brand-mark" aria-hidden="true">WM</span><span className="brand-type">WAN MEMORY</span></Link>
        <nav aria-label="Main navigation"><a href="#plans">Plans</a><Link href="/en/studio">Your studio</Link></nav>
        <CustomerLanguageLink to="ja" />
      </header>
      <section className={styles.hero}>
        <div>
          <p className="eyebrow">MOVING STORYBOOKS FOR YOUR DOG</p>
          <h1>{title}.</h1>
          <p>Send photos and five memories. We’ll illustrate them in watercolor and bring them to life in a film of about 40 seconds.</p>
          <p className={styles.price}>Video Plan · ¥{formatYen(MEMORY_VIDEO_PRICING.price)} JPY <small>tax included</small></p>
          {APPLICATIONS_OPEN ? <Link href="/en/start?plan=video-only" className="button button-primary">Start your story →</Link> : <p>New requests are currently closed.</p>}
          <p className={styles.note}>Start for free. Pay by card after reviewing the story concepts, confirmed price and delivery estimate.</p>
        </div>
        <figure>
          <video src="/works/nico.mp4" poster="/works/nico.jpg" width={1280} height={720} controls playsInline preload="none" aria-label="Sample film: Nico and five memories" />
          <figcaption>Nico and five memories · Sample film with Japanese captions</figcaption>
        </figure>
      </section>
      <section className={styles.section} aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol>
          <li><strong>Share five memories</strong><p>Create a free account, add your photos and tell us a little about each moment.</p></li>
          <li><strong>Choose your story</strong><p>We propose two concepts. Pick your favorite and review the details before paying.</p></li>
          <li><strong>Review and download</strong><p>Review the illustrated pages and preview video. Download the finished MP4 from your studio.</p></li>
        </ol>
      </section>
      <section id="plans" className={styles.section} aria-labelledby="prices">
        <h2 id="prices">Choose your plan</h2>
        <div className={styles.plans}>
          <article><h3>Video Plan</h3><p className={styles.price}>¥{formatYen(MEMORY_VIDEO_PRICING.price)} JPY <small>tax included</small></p><p>One finished MP4 with music and story captions.</p>{APPLICATIONS_OPEN && <Link href="/en/start?plan=video-only" className="button button-primary">Choose Video Plan →</Link>}</article>
          <article><h3>Storybook + Website Plan</h3><p className={styles.price}>¥{formatYen(MEMORY_FILM_PRICING.price)} JPY <small>tax included</small></p><p>Finished video, five illustrations, a dedicated website with an album, a mini character and eight LINE stickers.</p>{APPLICATIONS_OPEN && <Link href="/en/start?plan=memory-film" className="button button-outline">Choose Website Plan →</Link>}</article>
        </div>
        <p className={styles.note}>Both plans include revisions for up to two illustrated scenes and one video scene. Digital delivery typically takes 3–5 days after materials and payment are confirmed.</p>
      </section>
      <footer className={styles.footer}><Link href="/en/terms">Terms of Service</Link><Link href="/en/privacy">Privacy Policy</Link><Link href="/en/legal">Sales terms</Link><a href={`mailto:${SUPPORT_EMAIL}`}>Contact us</a></footer>
    </main>
  );
}
