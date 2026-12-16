import type { Metadata } from "next";
import Link from "next/link";
import { GuideWorkExample } from "../components/GuideWorkExample";
import { InfoPage } from "../components/InfoPage";
import { SeoGuideLinks } from "../components/SeoGuideLinks";
import { StartStoryLink } from "../components/StartStoryLink";
import { formatYen, MEMORY_FILM_PRICING, MEMORY_VIDEO_PRICING } from "../lib/pricing";
import { createGuideStructuredData } from "../lib/seo";
import { DEFAULT_SITE_ORIGIN } from "../lib/site";
import styles from "../aiken-photo-goods/photo-goods.module.css";

const path = "/aikenka-present";
const title = "愛犬家へのプレゼントの選び方｜犬を飼っている人が喜ぶ4つのアイデア";
const description =
  "犬を飼っている友人や家族へのプレゼントに迷ったら。愛犬と一緒に使えるもの、写真を使った記念品、撮影などの体験、思い出を物語にする贈り物の選び方と、贈る前に確認したいアレルギー・好み・写真のことをまとめました。";
const image = "/film/moka/05-storybook-lantern.webp";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title: `${title}｜WAN MEMORY`,
    description,
    url: path,
    type: "article",
    locale: "ja_JP",
    images: [{ url: image, width: 1672, height: 941, alt: "モカの動く絵本の一場面。夕暮れのランタンのそばにいる水彩タッチの絵本ページ" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

const ideas = [
  {
    name: "愛犬と一緒に使えるもの",
    use: "毎日のお散歩やおうち時間に",
    fit: "お散歩バッグ、レインコート、ベッド、ブランケットなど、飼い主さんと愛犬が一緒に使えるもの。実用的で、使うたびに贈り主を思い出してもらえます。",
    check: "サイズや好みは犬によって大きく違います。おやつやフードは、アレルギーや体調管理で食べられないものがないか、事前にさりげなく確認しましょう。",
  },
  {
    name: "愛犬の写真を使った記念品",
    use: "部屋に飾る・持ち歩く",
    fit: "フォトフレーム、写真パネル、キーホルダー、マグカップなど。飼い主さんがSNSに載せている写真から、お気に入りの一枚を選んで形にできます。",
    check: "SNSの画像は小さく、印刷すると粗くなることがあります。元の写真を送ってもらえるかが鍵になるので、サプライズにこだわりすぎないのがおすすめです。",
  },
  {
    name: "撮影やおでかけなどの体験",
    use: "思い出そのものを贈る",
    fit: "ペット撮影のギフト券や、犬と泊まれる宿、ドッグカフェなど。モノが増えるのを好まない方にも喜ばれやすい贈り物です。",
    check: "利用期限、予約の取りやすさ、犬の大きさや頭数の制限を確認しましょう。高齢の子や移動が苦手な子もいるので、無理のない内容を選びます。",
  },
  {
    name: "思い出を物語にして贈る",
    use: "家族で見返す",
    fit: "これまでの写真と出来事をつなげて、動画や絵本の形にする贈り物です。誕生日、うちの子記念日、引っ越しや新しい家族を迎えた節目に。",
    check: "思い出のエピソードや写真は、飼い主さんにしか分かりません。贈り主が申し込み、写真と思い出は飼い主さんと一緒に選ぶ、という贈り方が向いています。",
  },
] as const;

const faqs = [
  [
    "愛犬家へのプレゼント、予算の目安はありますか？",
    "誕生日などの気軽な贈り物なら、一般的な友人へのプレゼントと同じ感覚で考えて問題ありません。高価なものより、その子に合っているか、飼い主さんの暮らしに合っているかの方が喜ばれやすいポイントです。",
  ],
  [
    "おやつやフードを贈っても大丈夫ですか？",
    "喜ばれることも多い一方で、アレルギー、療法食、体重管理などで食べられないものがある子もいます。贈る前に飼い主さんに確認するか、食べ物以外の贈り物を選ぶと安心です。",
  ],
  [
    "愛犬を亡くした方へのプレゼントは？",
    "思い出の写真を使ったフォトフレームや、お花、手紙などを贈る方が多いです。気持ちが落ち着くまでの時間は人によって違うので、「今は飾れない」という方もいます。相手の様子を見て、無理に形にしなくても大丈夫です。",
  ],
  [
    "WAN MEMORYの動く絵本をプレゼントにできますか？",
    "できます。制作を始めるときに「記念日の贈り物にしたい」を選び、写真と五つの思い出を飼い主さんと一緒にご用意ください。完成した動画はMP4でお届けするので、受け取ったあとに飼い主さんへ送ることができます。",
  ],
] as const;

export default function AikenkaPresentPage() {
  const structuredData = [
    ...createGuideStructuredData({ path, title, description, faqs }),
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${DEFAULT_SITE_ORIGIN}${path}#article`,
      headline: title,
      description,
      inLanguage: "ja-JP",
      mainEntityOfPage: `${DEFAULT_SITE_ORIGIN}${path}`,
      image: `${DEFAULT_SITE_ORIGIN}${image}`,
      author: { "@type": "Organization", name: "WAN MEMORY", url: DEFAULT_SITE_ORIGIN },
      publisher: { "@type": "Organization", name: "WAN MEMORY", url: DEFAULT_SITE_ORIGIN },
    },
  ];

  return (
    <InfoPage
      eyebrow="GIFT GUIDE FOR DOG LOVERS"
      title={<><span className={styles.titlePhrase}>愛犬家へのプレゼントの</span><wbr /><span className={styles.titlePhrase}>選び方</span></>}
      lead="犬を飼っている友人や家族に、何を贈れば喜んでもらえる？ 愛犬家ならではの視点で、四つのアイデアと贈る前の確認ポイントをまとめました。"
      articleClassName={styles.article}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <Link href="/">WAN MEMORY</Link><span aria-hidden="true">/</span><span>愛犬家へのプレゼントの選び方</span>
      </nav>
      <p className={styles.byline}>編集：WAN MEMORY <span aria-hidden="true">/</span> <Link href="/guides">愛犬の思い出ガイド</Link></p>

      <section className={`seo-lead-panel ${styles.answer}`} aria-label="愛犬家へのプレゼント選びのポイント">
        <p className={styles.label}>迷ったら、ここから。</p>
        <h2>主役は、<br />飼い主さんと「うちの子」。</h2>
        <p>犬を飼っている人へのプレゼントは、<strong>愛犬と一緒に使えるもの、写真を使った記念品、体験、思い出を物語にする贈り物</strong>の四つから考えると選びやすくなります。</p>
        <p>どれを選ぶ場合も、「その子に合っているか」が喜ばれるかどうかの分かれ目です。この記事は人気ランキングではなく、選び方と確認ポイントをまとめたガイドです。</p>
      </section>

      <nav className="seo-toc" aria-label="この記事の目次">
        <p>この記事の目次</p>
        <ul>
          <li><a href="#ideas">愛犬家が喜ぶプレゼント、四つのアイデア</a></li>
          <li><a href="#before">贈る前に確認したい三つのこと</a></li>
          <li><a href="#occasion">シーン別の選び方</a></li>
          <li><a href="#storybook">思い出を「動く絵本」にして贈る</a></li>
          <li><a href="#faq">よくある質問</a></li>
        </ul>
      </nav>

      <section id="ideas">
        <h2>愛犬家が喜ぶプレゼント、四つのアイデア</h2>
        <p>実用品か、記念品か、体験か。相手の暮らし方と、贈るタイミングに合わせて選びましょう。</p>
        <div className={styles.formats}>
          {ideas.map((idea, index) => (
            <article className={styles.format} key={idea.name}>
              <header><span className={styles.number}>0{index + 1}</span><div><p className={styles.use}>{idea.use}</p><h3>{idea.name}</h3></div></header>
              <p>{idea.fit}</p>
              <p className={styles.check}><strong>贈る前に確認</strong>{idea.check}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="before">
        <h2>贈る前に確認したい三つのこと</h2>
        <ol className="seo-photo-list">
          <li><span>01</span><div><strong>犬の大きさ・年齢・体質</strong><p>小型犬と大型犬では使えるものがまったく違います。シニア期の子、食事制限のある子もいるので、食べ物や運動を伴う贈り物は特に確認が必要です。</p></div></li>
          <li><span>02</span><div><strong>飼い主さんの好みと住まい</strong><p>インテリアの雰囲気、飾る場所があるか、モノを増やしたくないタイプか。普段のSNSの投稿や部屋の様子がヒントになります。</p></div></li>
          <li><span>03</span><div><strong>写真を使ってよいか</strong><p>写真を使った記念品を作る場合は、使う写真を相手と一緒に選ぶと、仕上がりへの満足度も上がります。SNSの画像は解像度が足りないことがあるので、元の写真を送ってもらいましょう。</p></div></li>
        </ol>
      </section>

      <section id="occasion">
        <h2>シーン別、愛犬家へのプレゼントの選び方</h2>
        <h3 className={styles.subheading}>愛犬の誕生日・うちの子記念日</h3>
        <p>犬用のケーキやおもちゃに、一年の思い出を振り返れる記念品を添えるのもおすすめです。添える言葉に迷ったら<Link href="/dog-birthday-message">愛犬の誕生日メッセージ例文</Link>や<Link href="/uchinoko-kinenbi-message">うちの子記念日のメッセージ例文</Link>をどうぞ。</p>
        <h3 className={styles.subheading}>新しく犬を迎えた友人へ</h3>
        <p>お迎え直後は必要なものがそろっていないことも多いので、実用品が喜ばれやすい時期です。子犬の頃の写真はあっという間に貴重になるので、<Link href="/dog-growth-record">成長記録の残し方</Link>を一緒に伝えるのも素敵です。</p>
        <h3 className={styles.subheading}>シニア期の子と暮らす方へ</h3>
        <p>体にやさしいベッドやマットのほか、今の姿を残せる撮影や記念品も選ばれています。<Link href="/senior-dog-memories">老犬との思い出の残し方</Link>も参考にしてください。</p>
        <h3 className={styles.subheading}>愛犬を亡くした方へ</h3>
        <p>お花や手紙、写真を使ったフォトフレームなど、そっと寄り添う贈り物を。相手のペースを大切にしてください。<Link href="/pet-loss-aiken-omoide">ペットロスと思い出の残し方</Link>もあわせてご覧ください。</p>
      </section>

      <section id="storybook">
        <h2>思い出を「動く絵本」にして贈る</h2>
        <p>WAN MEMORYは、写真と五つのエピソードをもとに、<strong>AIを活用した水彩タッチの絵と文章</strong>を制作し、確認後に動きを加えた約40秒の「動く絵本」をお届けするサービスです。</p>
        <p>思い出のエピソードは飼い主さんにしか分からないため、<strong>贈り主が申し込み、写真と思い出は飼い主さんと一緒に選ぶ</strong>贈り方をおすすめしています。「どの思い出を入れる？」と話す時間そのものも、贈り物の一部になります。</p>
        <div className={styles.fitGrid}>
          <div><h3>動く絵本が合う贈り方</h3><ul><li>飼い主さんと一緒に写真や思い出を選べる</li><li>モノを増やさず、思い出を残す贈り物をしたい</li><li>離れて暮らす家族とも共有してほしい</li></ul></div>
          <div><h3>別の贈り物が合う場合</h3><ul><li>完全なサプライズにしたい</li><li>手に取れる物品を贈りたい</li><li>数日以内に渡す必要がある</li></ul></div>
        </div>
        <p>動画プランは約40秒の完成映像MP4を¥{formatYen(MEMORY_VIDEO_PRICING.price)}（税込）でお届けします。絵本ページ5枚や専用ホームページなどを含むプランは¥{formatYen(MEMORY_FILM_PRICING.price)}（税込）です。物語案の確認までは無料で、必要な素材とお支払いの確認後、通常3〜5日が制作期間の目安です。</p>
        <p><Link href="/#plans">プランの内容と料金</Link>・<Link href="/legal">納期や販売条件</Link>もあわせてご確認ください。</p>
      </section>

      <GuideWorkExample location="aikenka_present_guide_example" />

      <section id="faq" className="seo-faq">
        <h2>愛犬家へのプレゼントについてよくある質問</h2>
        {faqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">＋</span></summary><p>{answer}</p></details>)}
      </section>

      <aside className="seo-cta">
        <p>モノではなく、うちの子との思い出を贈りたい方へ。</p>
        <h2>まずは、実際の仕上がりを。</h2>
        <div><Link className="button button-primary" href="/film/moka-demo">完成作品を見てみる →</Link><StartStoryLink className="button button-outline" planId="video-only" ctaLocation="aikenka_present_bottom">動画プランで制作を始める</StartStoryLink></div>
      </aside>

      <section className={styles.references} aria-label="この記事の参考情報">
        <h2>この記事について</h2>
        <p>WAN MEMORYが、犬を飼っている方への贈り物を選ぶ際の考え方を整理したガイドです。紹介した商品やサービスの価格・仕様を保証するものではありません。個別の条件は各販売元でご確認ください。</p>
      </section>
      <SeoGuideLinks currentPath={path} />
    </InfoPage>
  );
}
