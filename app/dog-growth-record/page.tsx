import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GuideStoryOffer } from "../components/GuideStoryOffer";
import { InfoPage } from "../components/InfoPage";
import { SeoGuideLinks } from "../components/SeoGuideLinks";
import { createGuideStructuredData } from "../lib/seo";
import { DEFAULT_SITE_ORIGIN, SITE_NAME } from "../lib/site";
import guide from "../components/MemoryGuide.module.css";
import styles from "./dog-growth-record.module.css";

const path = "/dog-growth-record";
const title = "愛犬の成長記録の残し方｜子犬から続ける月1枚の写真とメモ";
const description = "愛犬の成長記録は月1枚の写真と一言から。子犬から成犬まで変化を見返しやすい定点写真の撮り方、スマホに残す記録メモの例、思い出を5枚に選ぶコツを紹介します。";
const published = "2026-12-10";
const image = "/film/moka/06-rainy-entryway.webp";
const imageAlt = "雨の日の玄関に立つトイプードルのモカ。窓枠と足元も一緒に写っています";
const shareImage = { url: image, width: 1448, height: 1086, alt: imageAlt };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title: `${title}｜${SITE_NAME}`,
    description,
    url: path,
    type: "article",
    publishedTime: published,
    locale: "ja_JP",
    images: [shareImage],
  },
  twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt: imageAlt }] },
};

const months = [
  { label: "お迎えの日", photo: "玄関から部屋をのぞく一枚。", note: "最初の夜は、玄関に置いた毛布から、私たちの足音をじっと聞いていた。" },
  { label: "お迎えから1か月", photo: "玄関のマットまで歩いて来た日の一枚。", note: "帰宅の音に気づくと、自分から玄関まで迎えに来てくれた。" },
  { label: "お迎えから半年", photo: "同じ玄関で、リードを見上げる一枚。", note: "今ではリードを手に取るだけで、私より先に玄関で待っている。" },
];

export default function DogGrowthRecordPage() {
  const url = `${DEFAULT_SITE_ORIGIN}${path}`;
  const publisher = { "@type": "Organization", name: SITE_NAME, url: DEFAULT_SITE_ORIGIN };
  const structuredData = [
    ...createGuideStructuredData({ path, title, description }),
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      headline: title,
      description,
      datePublished: published,
      inLanguage: "ja-JP",
      mainEntityOfPage: { "@id": `${url}#webpage` },
      image: `${DEFAULT_SITE_ORIGIN}${image}`,
      author: publisher,
      publisher,
    },
  ];

  return (
    <InfoPage
      eyebrow="DOG GROWTH JOURNAL"
      title={<><span className={guide.titlePhrase}>愛犬の成長記録の残し方。</span><wbr /><span className={guide.titlePhrase}>月1枚の写真と、一言から</span></>}
      lead="お迎えした日は毛布の上で様子を見ていた子が、数か月後には玄関まで迎えに来る。体の大きさも、暮らしに慣れていく様子も、同じ場所の写真と短いメモで見返せます。"
      articleClassName={guide.article}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <Link href="/">WAN MEMORY</Link><span aria-hidden="true">/</span>
        <span aria-current="page">愛犬の成長記録の残し方</span>
      </nav>
      <p className={guide.byline}>編集：WAN MEMORY <span aria-hidden="true">/</span><time dateTime={published}>2026年12月10日</time></p>

      <section className="seo-lead-panel">
        <h2>今月の写真を1枚選び、日付と出来事を書く</h2>
        <p>月ごとの成長を見返したいなら、普段よくいる場所で全身が入る写真を1枚。日付と「その頃よくしていたこと」をスマホのメモに書き、成長記録用のアルバムに写真を追加します。最初の1枚は、今日撮っても、すでにある写真から選んでも大丈夫です。</p>
      </section>

      <nav className="seo-toc" aria-label="この記事の目次">
        <p>この記事の目次</p>
        <ul>
          <li><a href="#monthly-photo">毎月の写真を見比べやすく撮る</a></li>
          <li><a href="#journal">写真に添える記録メモの例</a></li>
          <li><a href="#album">成長アルバムの5枚を選ぶ</a></li>
          <li><a href="#faq">よくある質問</a></li>
        </ul>
      </nav>

      <section id="monthly-photo">
        <h2>愛犬の成長を比べやすい「定点写真」の撮り方</h2>
        <p>定点写真は、毎回ほぼ同じ場所と角度から撮る写真です。お気に入りのマットや窓辺で始めると、ポーズを取ってもらわなくても続けやすくなります。</p>
        <div className={styles.photoTips}>
          <figure>
            <Image src={image} alt={imageAlt} width={1448} height={1086} unoptimized />
            <figcaption>足元や窓枠まで入れると、同じ場所で構図を合わせやすくなります。撮影構図の例（公開サンプル「モカ」）。</figcaption>
          </figure>
          <ul className={guide.checklist}>
            <li><strong>場所をひとつ決める。</strong> 部屋の角や窓枠など、あとから同じ位置を探せる目印を画面に入れます。</li>
            <li><strong>スマホの高さと向きをそろえる。</strong> 床に座る位置とスマホの倍率を覚えておき、体が大きくなっても全身が入りそうな余白を残します。</li>
            <li><strong>月に1枚、自然に撮れたものを選ぶ。</strong> 撮影日を逃したら、その月にある別の写真を使います。撮れなかった月は空けて、次の月から続けます。</li>
          </ul>
        </div>
        <p>体の大きさを見返す写真とは別に、ひと月に一度だけ、気に入った仕草を短い動画に残しても。たとえば、初めてお気に入りのおもちゃを運んだときや、帰宅時にしっぽを振ってくれたときです。</p>
      </section>

      <section id="journal">
        <h2>写真に添える成長記録メモの例</h2>
        <p>メモは「撮影日／お迎えからの期間／写真に写らない一言」の三つ。年齢が分かる場合は「生後5か月」のように添えます。生まれた日が不明なら、お迎えからの期間だけで見返せます。</p>
        <ul className={styles.journalExamples}>
          {months.map(({ label, photo, note }) => (
            <li className={guide.card} key={label}>
              <h3>{label}</h3>
              <p>{photo}</p>
              <p className={guide.tip}><strong>一言メモの例</strong><br />{note}</p>
            </li>
          ))}
        </ul>
        <p>写真は「モカの成長記録」のような名前でまとめ、メモには一枚を探せる日付を書きます。ご家族それぞれのスマホに写真がある場合は、<Link href="/aiken-shashin-seiri">愛犬の写真を整理・保存する方法</Link>も参考にしてください。</p>
      </section>

      <section id="album">
        <h2>成長アルバムを5枚にまとめるなら</h2>
        <p>月ごとの写真を全部並べると変化が見えます。5枚に絞って一年を振り返るときは、同じ場所の写真を最初と最後に置き、間に違う場所や出来事を入れると、その頃の暮らしも思い出せます。</p>
        <ol className={guide.checklist}>
          <li><strong>はじまり。</strong> お迎えの日や、手元にあるいちばん古い一枚。</li>
          <li><strong>家に慣れた頃。</strong> 自分で見つけた寝場所や、落ち着くようになった場面。</li>
          <li><strong>はじめての体験。</strong> 初めて行った公園や、新しいおもちゃで遊んだ日。</li>
          <li><strong>今も続いている習慣。</strong> ごはんの前に待つ場所や、散歩前のしぐさ。</li>
          <li><strong>今の一枚。</strong> 最初と同じ場所で撮り、変わったところを一文に。</li>
        </ol>
        <p>選んだ写真を自分でつなげたい方には、<Link href="/aiken-shashin-douga">愛犬の写真を動画にする方法</Link>も紹介しています。</p>
      </section>

      <section className="seo-faq" id="faq">
        <h2>愛犬の成長記録についてよくある質問</h2>
        <details><summary>成犬を迎えた場合、いつから始めればよいですか？<span aria-hidden="true">＋</span></summary><p>一緒に暮らし始めた日からで大丈夫です。体の大きさだけでなく、安心できる場所が増えたことや、休日の過ごし方が変わったことも記録に残せます。</p></details>
        <details><summary>子犬の写真が少なくても、成長記録にできますか？<span aria-hidden="true">＋</span></summary><p>手元にあるいちばん古い写真と最近の写真の2枚から始められます。日付が分からない場面は、「お迎えした頃」など、覚えている範囲で書きましょう。</p></details>
        <details><summary>毎月同じ姿勢で撮る必要はありますか？<span aria-hidden="true">＋</span></summary><p>場所や角度のどちらかが近いだけでも見返しやすくなります。愛犬がくつろいでいれば、その姿を選びましょう。</p></details>
      </section>

      <GuideStoryOffer location="dog_growth_record" heading="成長の節目を、5枚の写真から動く絵本に。" />
      <SeoGuideLinks currentPath={path} />
    </InfoPage>
  );
}
