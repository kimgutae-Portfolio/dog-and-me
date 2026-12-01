import Link from "next/link";
import { formatYen, MEMORY_FILM_PRICING, MEMORY_VIDEO_PRICING } from "../lib/pricing";
import { videoWorks } from "../lib/works";
import { GuideStoryVideo } from "./GuideStoryVideo";
import { GuideWorkLink } from "./GuideWorkLink";
import { StartStoryLink } from "./StartStoryLink";
import styles from "./GuideStoryOffer.module.css";

export function GuideStoryOffer({ location, heading = "その「ありがとう」を、愛犬が主人公の物語に。", id = "storybook" }: { location: string; heading?: string; id?: string }) {
  const work = videoWorks[0];
  return <section className={styles.offer} id={id} aria-labelledby={`${id}-title`}>
    <header>
      <p className={styles.kicker}>写真と言葉を、作品に残すなら</p>
      <h2 id={`${id}-title`}>{heading}</h2>
      <p>写真5枚と思い出から、水彩タッチの絵と文章・BGMでつなぐ、約40秒の「動く絵本」を制作します。</p>
    </header>
    <figure className={styles.example}>
      <GuideStoryVideo work={work} location={location} />
      <figcaption>制作例「{work.title}」。五つの思い出をつないだ、約40秒の公開作品です。</figcaption>
    </figure>
    <div className={styles.plans}>
      <article className={styles.plan}>
        <p className={styles.planLabel}>動画だけで残したい方に</p>
        <h3>動画プラン</h3>
        <p className={styles.price}>¥{formatYen(MEMORY_VIDEO_PRICING.price)}<small>税込</small></p>
        <p>完成した動画MP4を保存して、ご家族で何度でも。ホームページ・LINEスタンプは含みません。</p>
        <StartStoryLink className={`button ${styles.primary}`} planId="video-only" ctaLocation={`${location}_video_plan`}>動画プランで制作を始める <span aria-hidden="true">→</span></StartStoryLink>
      </article>
      <article className={styles.plan}>
        <p className={styles.planLabel}>絵本ページと、専用の場所も一緒に</p>
        <h3>絵本＋ホームページプラン</h3>
        <p className={styles.price}>¥{formatYen(MEMORY_FILM_PRICING.price)}<small>税込</small></p>
        <p>動画に加え、絵本ページ5枚・専用ホームページ・ミニキャラクター・LINEスタンプ8種類も。</p>
        <StartStoryLink className={`button ${styles.secondary}`} planId="memory-film" ctaLocation={`${location}_full_plan`}>ホームページ付きで始める <span aria-hidden="true">→</span></StartStoryLink>
      </article>
    </div>
    <p className={styles.process}>AIを活用して絵と文章を制作し、ご確認後に動きを加えます。紙の本や物品の配送は含まれません。</p>
    <p className={styles.terms}>物語案と制作条件を確認してからお支払い。必要な素材とお支払いの確認後、通常3〜5日が制作期間の目安です。ご希望の納品日がある場合は、<Link href="/contact">申し込み前に納品可能日をご確認ください</Link>。</p>
    <div className={styles.links}><GuideWorkLink location={`${location}_website_example`}>専用ホームページの完成例を見る →</GuideWorkLink><Link href="/#plans">2つのプランを詳しく見る →</Link></div>
  </section>;
}
