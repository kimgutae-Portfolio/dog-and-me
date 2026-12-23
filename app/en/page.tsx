import { QuizInvite } from "../quiz/QuizInvite";
import type { Metadata } from "next";
import Link from "next/link";
import { CustomerLanguageLink } from "../components/CustomerLanguageLink";
import { APPLICATIONS_OPEN, SUPPORT_EMAIL } from "../lib/site";
import { formatYen, MEMORY_FILM_PRICING, MEMORY_VIDEO_PRICING } from "../lib/pricing";
import { BrandLogo } from "../components/BrandLogo";
import { HomeFilmPreview } from "../components/HomeFilmPreview";
import { HomeStudioLink } from "../components/HomeStudioLink";
import { HomeWorks } from "../components/HomeWorks";
import { GiftIdeas } from "../components/GiftIdeas";
import home from "../Home.module.css";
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
    <main className={`${home.home} ${styles.page}`}>
      <header className={styles.header}>
        <Link className="brand" href="/en"><BrandLogo /></Link>
        <nav aria-label="Main navigation">
          <a href="#works">Films</a><a href="#gifts">Gifts</a><a href="#flow">How it works</a><a href="#plans">Plans</a>
          <Link href="/en/auth">Sign in</Link>
        </nav>
        <CustomerLanguageLink to="ja" />
        <HomeStudioLink className={styles.studio} location="header" locale="en">Your studio</HomeStudioLink>
      </header>
      <section className={home.cover} aria-labelledby="hero-title">
        <div className={home.spread}>
          <div className={home.intro}>
            <h1 id="hero-title">Your dog’s <br />animated film.</h1>
            <p>We turn five photos and your memories into a 40-second watercolor animation you can save on your phone.</p>
          </div>
          <HomeFilmPreview english />
          <div className={home.offer}>
            <p className={home.price}>Video Plan <strong>¥{formatYen(MEMORY_VIDEO_PRICING.price)}</strong><small>JPY, tax included</small></p>
            <div className={home.actions} data-home-actions>
              {APPLICATIONS_OPEN ? <HomeStudioLink className={home.primary} location="hero" locale="en">Visit the studio</HomeStudioLink> : <p>New requests are currently closed.</p>}
              <a className={home.compare} href="#works">More films</a>
            </div>
            <p className={home.note}>Explore without signing in. Review your story ideas for free before paying. Sample films have Japanese captions.</p>
          </div>
        </div>
      </section>
      <HomeWorks english />
      <GiftIdeas locale="en" />
      <QuizInvite locale="en" />
      <section className={styles.section} id="flow" aria-labelledby="how">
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
          <article><h3>Video Plan</h3><p className={styles.price}>¥{formatYen(MEMORY_VIDEO_PRICING.price)} JPY <small>tax included</small></p><p>One finished MP4 with music and story captions.</p>{APPLICATIONS_OPEN && <Link href="/en/start?plan=video-only" className="button button-primary">Choose Video Plan</Link>}</article>
          <article><h3>Storybook + Website Plan</h3><p className={styles.price}>¥{formatYen(MEMORY_FILM_PRICING.price)} JPY <small>tax included</small></p><p>Finished video, five illustrations, a dedicated website with an album, a mini character and eight LINE stickers.</p>{APPLICATIONS_OPEN && <Link href="/en/start?plan=memory-film" className="button button-outline">Choose Website Plan</Link>}</article>
        </div>
        <p className={styles.note}>Pay by card after reviewing your story, price and delivery estimate. Both plans include revisions for up to two illustrated scenes and one video scene. Digital delivery typically takes 3–5 days after materials and payment are confirmed.</p>
      </section>
      <footer className={styles.footer}><Link href="/en/terms">Terms of Service</Link><Link href="/en/privacy">Privacy Policy</Link><Link href="/en/legal">Sales terms</Link><a href={`mailto:${SUPPORT_EMAIL}`}>Contact us</a></footer>
    </main>
  );
}
