import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GuideStoryOffer } from "../components/GuideStoryOffer";
import { InfoPage } from "../components/InfoPage";
import { SeoGuideLinks } from "../components/SeoGuideLinks";
import guide from "../components/MemoryGuide.module.css";
import { createGuideStructuredData } from "../lib/seo";
import { DEFAULT_SITE_ORIGIN, SITE_NAME } from "../lib/site";
import styles from "./dog-trip-photos.module.css";

const path = "/dog-trip-photos";
const title = "犬連れ旅行の写真の撮り方｜愛犬との旅を残す5つの場面";
const description = "犬連れ旅行で愛犬の写真を撮るなら、出発・到着・夢中になった瞬間・休憩・帰宅の5場面。スマホで風景と表情を撮り分けるコツや、帰宅後に写真を選び、旅の一言を添える方法を紹介します。";
const published = "2026-12-16";
const photo = {
  url: "/film/moka/09-autumn-ginkgo.webp",
  width: 1447,
  height: 1087,
  alt: "黄色いイチョウの葉が広がる道を歩く、トイプードルのモカ",
};

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title: `${title}｜${SITE_NAME}`, description, url: path, type: "article", publishedTime: published, locale: "ja_JP", images: [photo] },
  twitter: { card: "summary_large_image", title, description, images: [{ url: photo.url, alt: photo.alt }] },
};

const scenes = [
  {
    title: "出発前｜荷物のそばで待つ姿",
    photo: "旅バッグやいつものリードを背景に、玄関で支度を見守る愛犬を一枚。あとから見返すと、出かける前のそわそわした時間まで思い出せます。",
    note: "バッグを玄関に置くと、出発までずっとその横に座っていた。",
  },
  {
    title: "到着｜どこに来たかが分かる一枚",
    photo: "宿の看板や山の稜線など、その場所らしいものと愛犬を一緒に。場所が分かるように、少し引いて撮ります。",
    note: "湖が見えたところで立ち止まり、しばらく風の匂いをかいでいた。",
  },
  {
    title: "夢中になった瞬間｜旅先で出会ったもの",
    photo: "落ち葉を踏んだり、初めて見る木の実をのぞき込んだり。愛犬の目線までスマホを下げると、見ているものと表情を同じ画面に入れやすくなります。",
    note: "落ち葉が音を立てるたび、足元を振り返っていた。",
  },
  {
    title: "休憩｜いつもの物に安心する姿",
    photo: "宿で慣れた毛布にくるまったり、テラスでひと休みしたり。毛布や窓の光も入れると、旅先でどんなふうに過ごしたかが伝わります。",
    note: "持ってきたいつもの毛布を広げたら、すぐに丸くなった。",
  },
  {
    title: "帰宅｜旅の終わりの表情",
    photo: "家に戻ってから、水を飲む姿や、いつもの場所で眠る姿を一枚。出発前と同じ玄関で撮れたら、最初の写真と並べて楽しめます。",
    note: "帰るとすぐ定位置へ。寝息を聞いて、私もようやく旅が終わった気がした。",
  },
];

export default function DogTripPhotosPage() {
  const url = new URL(path, DEFAULT_SITE_ORIGIN).toString();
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
      image: new URL(photo.url, DEFAULT_SITE_ORIGIN).toString(),
      mainEntityOfPage: { "@id": `${url}#webpage` },
      author: publisher,
      publisher,
    },
  ];

  return (
    <InfoPage
      eyebrow="TRAVEL WITH YOUR DOG"
      title={<><span className={guide.titlePhrase}>犬連れ旅行の写真の撮り方。</span><wbr /><span className={guide.titlePhrase}>愛犬との旅を、5枚に</span></>}
      lead="玄関で待っていた顔、初めての場所で立ち止まった足、宿で眠る姿。出発から帰宅まで、あとで旅を振り返りやすい5つの場面を紹介します。"
      articleClassName={guide.article}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <Link href="/">WAN MEMORY</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">犬連れ旅行の写真の撮り方</span>
      </nav>
      <p className={guide.byline}>編集：WAN MEMORY <span aria-hidden="true">/</span><time dateTime={published}>2026年12月16日</time></p>

      <nav className="seo-toc" aria-label="この記事の目次">
        <p>この記事の目次</p>
        <ul>
          <li><a href="#scenes">旅の思い出に残したい5つの場面</a></li>
          <li><a href="#smartphone">旅先でスマホ撮影するコツ</a></li>
          <li><a href="#album">帰宅後に写真を選び、一言を添える</a></li>
          <li><a href="#faq">よくある質問</a></li>
        </ul>
      </nav>

      <section id="scenes">
        <h2>犬連れ旅行で撮っておきたい5つの場面</h2>
        <p>場所が分かる写真を一枚、愛犬の表情や仕草が分かる写真も一枚。撮れそうなところから選び、気づいたことを一言メモしておくと、家に帰ってから写真を並べやすくなります。</p>
        <ol className={`${guide.checklist} ${styles.scenes}`}>
          {scenes.map(({ title, photo, note }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{photo}</p>
              <p className={guide.tip}><strong>添える一言の例</strong>　{note}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="smartphone">
        <h2>旅先で愛犬をスマホ撮影するときのコツ</h2>
        <ul className={guide.checklist}>
          <li><strong>風景は引いて、表情は愛犬の高さで。</strong> 風景と撮るときは、愛犬の足元まで残します。表情を撮るときは顔をタップしてピントを合わせ、後ろに人や車が入りにくい角度を選びます。</li>
          <li><strong>動いているときは、短い連写で。</strong> 歩いてくる場面なら、通る場所にスマホを向けて待ちます。撮り終えたら耳や目が見え、足の運びが自然なものを一枚選びます。</li>
          <li><strong>撮れる場所で、短く。</strong> 宿や施設では撮影できる場所とペットの利用ルールを確認します。混雑した場所では撮影を後回しにし、落ち着ける場所で自然な様子を撮ります。</li>
        </ul>
        <p>屋外の光を使う撮り方は、<a href="https://goguidedogs.jp/column/smartphone_photo">盲導犬総合支援センターのスマホ撮影ガイド</a>も参考になります。</p>
      </section>

      <section id="album">
        <h2>帰宅後は、旅の写真を順番に並べて一言を添える</h2>
        <p>同じ場所で何枚も撮ったら、「どこかが分かる一枚」と「この子らしい表情が見える一枚」を分けて見比べます。アルバムを短くまとめるなら、出発から帰宅までの違う場面を一枚ずつ選びましょう。</p>
        <p>アルバム名には年月と行き先を入れ、メモには写真からは分からない音や仕草を。「公園で散歩」なら、「落ち葉を踏む音に気づいて、急に足元をのぞき込んだ」のように書けます。</p>
        <div className={`guide-example-images ${styles.examples}`}>
          <figure>
            <Image src={photo.url} alt={photo.alt} width={photo.width} height={photo.height} unoptimized />
            <figcaption>公開サンプル「モカ」の基準写真。イチョウの色と足元が、場面を思い出す手がかりになります。</figcaption>
          </figure>
          <figure>
            <Image src="/film/moka/04-storybook-autumn.webp" alt="イチョウ並木を歩くモカを描いた水彩タッチの絵本ページ" width={1672} height={941} unoptimized />
            <figcaption>同じ場面を描いた絵本ページ。景色と愛犬のしぐさを一場面に残した制作例です。</figcaption>
          </figure>
        </div>
        <p>家族のスマホに写真が分かれているときは、<Link href="/aiken-shashin-seiri">愛犬の写真を整理・保存する方法</Link>を参考に。写真を自分でつないで見返すなら、<Link href="/aiken-shashin-douga">愛犬の写真を動画にする手順</Link>も紹介しています。</p>
      </section>

      <section id="faq" className="seo-faq">
        <h2>犬連れ旅行の写真についてよくある質問</h2>
        <details><summary>雨の日は何を撮ればよいですか？<span aria-hidden="true">＋</span></summary><p>撮影できる場所で、窓の外を見ている姿や、部屋でくつろぐ様子を。窓の雨粒や入口に置いた傘が写ると、その日の天気も見返せます。</p></details>
        <details><summary>日帰りのお出かけでも、5枚にまとめられますか？<span aria-hidden="true">＋</span></summary><p>まとめられます。玄関、着いた場所、散歩中の表情、水を飲む休憩、家で落ち着いた姿のように、短いお出かけでも違う場面を選べます。</p></details>
        <details><summary>旅先で撮った写真は縦と横が混ざっていてもよいですか？<span aria-hidden="true">＋</span></summary><p>アルバムなら混ざっていても大丈夫です。横長の動画にも使いたい写真は、愛犬の耳や足元の周りに余白があるものを選ぶと、画面に合わせやすくなります。</p></details>
      </section>

      <GuideStoryOffer location="dog_trip_photos" heading="愛犬と出かけた一日を、5枚の写真から動く絵本に。" />
      <SeoGuideLinks currentPath={path} />
    </InfoPage>
  );
}
