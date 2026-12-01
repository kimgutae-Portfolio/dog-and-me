import type { Metadata } from "next";
import Link from "next/link";
import { GuideStoryOffer } from "../components/GuideStoryOffer";
import { InfoPage } from "../components/InfoPage";
import { SeoGuideLinks } from "../components/SeoGuideLinks";
import { createGuideStructuredData } from "../lib/seo";
import { DEFAULT_SITE_ORIGIN, SITE_NAME } from "../lib/site";
import styles from "../components/MemoryGuide.module.css";

const path = "/senior-dog-memories";
const title = "老犬との思い出の残し方｜いつもの日常を写真・動画・言葉に";
const description =
  "シニア犬と暮らす毎日に、写真・短い動画・一言を残す六つのアイデア。窓辺の寝顔、いつもの足音、お気に入りの場所など、今ある日常から選び、五枚の写真にまとめる方法を紹介します。";
const image = "/film/moka/09-autumn-ginkgo.webp";
const imageAlt = "散歩道を歩く犬の公開サンプル写真";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title: `${title}｜${SITE_NAME}`,
    description,
    url: path,
    type: "article",
    locale: "ja_JP",
    images: [{ url: image, width: 1447, height: 1087, alt: imageAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [{ url: image, alt: imageAlt }],
  },
};

const scenes = [
  {
    heading: "窓辺でくつろぐ、いつもの時間",
    photo: "寝顔だけでなく、窓やクッションが少し入る一枚を。どこで過ごしていたのかも写しておきます。",
    video: "そのままくつろいでいる様子を数秒。顔をこちらへ向けてもらわず、今の姿を撮ります。",
    caption: "午後はこの窓辺が定位置。隣で本を読んでいると、いつの間にか一緒にうとうと。",
  },
  {
    heading: "ごはんの前の、わが家のひとコマ",
    photo: "いつもの器のそばで過ごす姿を、少し離れた位置から。器や床も、その頃の暮らしの目印になります。",
    video: "食事を用意しているときの自然な様子と、器を置く音などを短く残します。",
    caption: "ごはんの支度をしていると、今日もいつもの場所で待っていたね。",
  },
  {
    heading: "部屋を歩く姿と、小さな足音",
    photo: "いつもの部屋を移動しているところを一枚。行き先や周りの家具も、あとで場面を思い出す手がかりになります。",
    video: "自然に歩き始めたときに、スマホを静かに構えて撮ります。家の中の音も一緒に入れておきます。",
    caption: "リビングからこちらへ来る足音。顔を見る前に、来てくれたと分かる。",
  },
  {
    heading: "使い慣れた毛布や、お気に入りのもの",
    photo: "愛犬と毛布、おもちゃなどを一緒に。いつもどう使っているかが分かる構図を選びます。",
    video: "毛布に顔をうずめる、そばで休むなど、そのときにしている動作を短く撮ります。",
    caption: "何度洗っても、やっぱりこの毛布。今日も端っこを自分で整えて落ち着きました。",
  },
  {
    heading: "いつもの呼びかけが聞こえる場面",
    photo: "普段のやりとりの中で、ふとこちらを見た表情を。横顔や少し首を傾けた姿も選べます。",
    video: "自然にやりとりしているときに、ご家族の声と愛犬の様子を一緒に残します。",
    caption: "いつもの呼び方で声をかけたら、少しだけこちらを向いてくれた午後。",
  },
  {
    heading: "家族の隣で過ごす、何もないひととき",
    photo: "ソファの隣や足元など、一緒に過ごす距離が分かる一枚を撮ります。",
    video: "テレビの音や家族の会話が聞こえる、普段の部屋の様子を数秒残します。",
    caption: "特に何をするでもなく、みんなで同じ部屋にいた日。あなたはいつもの席。",
  },
] as const;

const faqs = [
  [
    "シニア犬との思い出は、家の中の写真だけでも残せますか？",
    "残せます。お気に入りの場所、いつもの器、家族の隣で過ごす姿など、家の中にも記録したい場面があります。写真に、その日覚えておきたいことを一文添えてみましょう。",
  ],
  [
    "毎日撮影したり、たくさん写真を選んだりする必要はありますか？",
    "ありません。撮れたときの一枚から始められます。週末などにお気に入りを一枚選び、写真の場面や気持ちを短く書いておく方法もあります。",
  ],
  [
    "子犬の頃の写真と、今の写真を一緒にまとめてもよいですか？",
    "はい。同じ場所や好きなものなどを手がかりに並べると、変わったところも変わらないところも見返せます。撮影時期が分かるものは添え、分からない日付や出来事は無理に決めずに残しましょう。",
  ],
  [
    "WAN MEMORYの動く絵本には、実際の声や動きも入りますか？",
    "動く絵本は写真とエピソードをもとにした水彩タッチの絵・文章・BGMの作品で、実際に撮影した動きや声を収録する形式ではありません。ご家族の声や愛犬の足音も残したい場合は、スマホで撮った元の動画を保存しておけます。",
  ],
] as const;

export default function SeniorDogMemoriesPage() {
  const url = `${DEFAULT_SITE_ORIGIN}${path}`;
  const organization = { "@type": "Organization", name: SITE_NAME, url: DEFAULT_SITE_ORIGIN };
  const structuredData = [
    ...createGuideStructuredData({ path, title, description, faqs }),
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      headline: title,
      description,
      inLanguage: "ja-JP",
      mainEntityOfPage: url,
      image: `${DEFAULT_SITE_ORIGIN}${image}`,
      author: organization,
      publisher: organization,
    },
  ];

  return (
    <InfoPage
      eyebrow="EVERYDAY MEMORIES"
      title={
        <>
          <span className={styles.titlePhrase}>老犬との思い出を、</span>
          <wbr />
          <span className={styles.titlePhrase}>いつもの日常から</span>
        </>
      }
      lead="窓辺の寝顔、部屋を歩く足音、家族の隣の定位置。シニア犬と暮らす毎日を、写真と短い動画、一言の記録に残すアイデアをまとめました。"
      articleClassName={styles.article}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <Link href="/">WAN MEMORY</Link>
        <span aria-hidden="true">/</span>
        <span>老犬との思い出の残し方</span>
      </nav>
      <p className={styles.byline}>
        編集：WAN MEMORY <span aria-hidden="true">/</span>
        <Link href="/guides">愛犬の思い出ガイド</Link>
      </p>

      <section className="seo-lead-panel">
        <h2>今日の一枚に、「いつものこと」を一言</h2>
        <p>同じ場所で撮った写真にも、その日の暮らしが残っています。「この席で待っていた」「今日は隣で本を読んだ」。ご家族が思い出す場面を一言添えるところから始めてみてください。</p>
        <p>写真は姿や場所を、短い動画は動きや音を、言葉は写真に写らない出来事や気持ちを残せます。すでにスマホにある一枚を選ぶ方法でも大丈夫です。</p>
      </section>

      <nav className="seo-toc" aria-label="この記事の目次">
        <p>この記事の目次</p>
        <ul>
          <li><a href="#scenes">日常から選ぶ六つの場面</a></li>
          <li><a href="#recording">写真・動画・言葉を残すコツ</a></li>
          <li><a href="#five-photos">五枚にまとめるなら</a></li>
          <li><a href="#storybook">動く絵本として残す方法</a></li>
          <li><a href="#faq">よくある質問</a></li>
        </ul>
      </nav>

      <section id="scenes">
        <h2>シニア犬との日常から選ぶ、六つの場面</h2>
        <p>いつも過ごしている場所や、自然にしていることから選びます。下の言葉の例は、ご家庭で実際にあった出来事に置き換えてお使いください。</p>
        <ul className={styles.cards}>
          {scenes.map(({ heading, photo, video, caption }) => (
            <li className={styles.card} key={heading}>
              <h3>{heading}</h3>
              <p><strong>写真</strong>　{photo}</p>
              <p><strong>短い動画</strong>　{video}</p>
              <p className={styles.tip}><strong>添える一言の例</strong><br />{caption}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="recording">
        <h2>写真・動画・言葉を、あとから見返しやすく</h2>
        <h3>写真は、愛犬の目線と場所の雰囲気を</h3>
        <p>スマホを愛犬の目の高さまで下げ、普段くつろぐ場所で撮ってみます。明るい時間の窓からの光を使う方法もあります。撮影の基本は、<a href="https://fujifilmmall.jp/smartphone-sense-up/pet/">富士フイルムのペット撮影テクニック</a>でも紹介されています。</p>
        <h3>動画は、数秒の場面を元の音と一緒に</h3>
        <p>スマホを構えたら、自然にしていることを短く撮って保存します。足音や家族の呼びかけも残したい一場面では、あとから音楽を付ける前の元動画も取っておきましょう。</p>
        <h3>言葉は、日付・場面・覚えていたいことを</h3>
        <p>「いつ」「どこで」「何をしていたか」に、覚えておきたいことを一文足します。「寝ている写真」なら、「洗濯物をたたむ隣で、午後いっぱい一緒にいた」と書くと、写真の外の時間も残せます。</p>
        <p>写真や動画を探しやすくしたい方は、<Link href="/aiken-shashin-seiri">愛犬の写真を整理・保存する方法</Link>もご覧ください。</p>
      </section>

      <section id="five-photos">
        <h2>いつもの毎日を、五枚にまとめるなら</h2>
        <p>一日ですべて撮る必要はありません。スマホにある写真から、思い浮かぶ場面を五つ選んでみましょう。</p>
        <ol className={styles.checklist}>
          <li><strong>よく過ごす場所</strong> — 窓辺、クッション、部屋の定位置。</li>
          <li><strong>毎日のひとコマ</strong> — ごはんの前や、部屋を移動する姿。</li>
          <li><strong>好きなもの</strong> — 毛布やおもちゃと一緒の一枚。</li>
          <li><strong>家族と過ごす時間</strong> — 隣でくつろぐ姿や、いつものやりとり。</li>
          <li><strong>いま残したい表情</strong> — ご家族が「この子らしい」と感じる一枚。</li>
        </ol>
        <p>それぞれに、写真の場面と短いエピソードを添えます。昔から同じものが好きなら子犬の頃の写真と並べても、今の暮らしだけでまとめても、ひとつの記録になります。</p>
        <p>アルバムや日記など、残す形を比べたい方は、<Link href="/inu-omoide-zukuri">犬との思い出作りアイデア</Link>や<Link href="/aiken-omoide-douga">愛犬の思い出を残す方法</Link>も参考になります。</p>
      </section>

      <aside className={styles.note} aria-label="元の動画と動く絵本の残し方">
        <p>ご家族の声や愛犬の足音は、スマホで撮った元の動画に。写真の場面やエピソードを絵と文章で楽しみたいときは、動く絵本という残し方もあります。</p>
        <p>WAN MEMORYは、写真をもとに水彩タッチの絵を制作し、文章とBGMを添える作品です。ご家庭の元動画も一緒に保存しておくと、それぞれの形で見返せます。</p>
      </aside>

      <GuideStoryOffer
        location="senior_dog_memories"
        heading="いつもの毎日を、愛犬が主人公の物語に。"
      />

      <section id="faq" className="seo-faq">
        <h2>老犬との思い出の残し方についてよくある質問</h2>
        {faqs.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}<span aria-hidden="true">＋</span></summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
      <SeoGuideLinks currentPath={path} />
    </InfoPage>
  );
}
