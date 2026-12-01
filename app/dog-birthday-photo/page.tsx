import type { Metadata } from "next";
import Link from "next/link";
import { GuideStoryOffer } from "../components/GuideStoryOffer";
import { InfoPage } from "../components/InfoPage";
import { SeoGuideLinks } from "../components/SeoGuideLinks";
import { createGuideStructuredData } from "../lib/seo";
import { DEFAULT_SITE_ORIGIN, SITE_NAME } from "../lib/site";
import styles from "../components/MemoryGuide.module.css";

const path = "/dog-birthday-photo";
const title = "愛犬の誕生日写真をおうちで｜スマホで残す撮り方と構図";
const description =
  "愛犬の誕生日写真を自宅で撮りたい方へ。スマホで試せる光・目線・背景の整え方と、年齢や成長を残す六つの撮影アイデアを紹介します。撮った写真に言葉を添え、一年の思い出としてまとめる方法も。";
const image = "/film/moka/09-autumn-ginkgo.webp";
const imageAlt = "銀杏の散歩道を歩く犬の公開サンプル写真";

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

const photoIdeas = [
  {
    heading: "窓辺で、いつもの顔を一枚",
    body: "昼間の窓の近くで、顔に光が届く向きを探します。画面で目と毛色が見えるかを確かめ、暗ければ立つ位置や撮る方向を少し変えてみましょう。",
    tip: "カメラに向いた顔だけでなく、外を眺める横顔も候補になります。",
  },
  {
    heading: "目線の高さで、表情を主役に",
    body: "スマホを愛犬の目の高さまで下げてみます。顔を大きく撮るときは、目の位置を画面でタップしてピントを確認。真上からの写真と撮り比べると、見える表情の違いが分かります。",
    tip: "正面を向く一瞬にこだわらず、自然にこちらを見たときにも撮っておきます。",
  },
  {
    heading: "お気に入りの場所ごと残す",
    body: "いつものクッションや窓際など、よく過ごす場所で撮ります。顔の近くに写る荷物を少し整え、少し引いた一枚も保存すると、その頃の暮らしが伝わります。",
    tip: "「今年もこのクッションが定位置でした」など、場所の思い出を添えられます。",
  },
  {
    heading: "名前と年齢を、写真の余白に添える",
    body: "愛犬を画面の左右どちらかに寄せ、反対側に少し余白を残します。撮影後に名前・年齢・日付を入れると、飾りを用意しない日でも、その年の記念写真になります。",
    tip: "文字入りの画像と、文字を載せていない元の写真を両方保存しておきます。",
  },
  {
    heading: "去年と同じ場所で、今の一枚を",
    body: "去年の写真があれば、撮った場所やカメラの高さを参考にします。同じ窓や敷物を目印に二枚を並べると、成長や、その子らしく変わらないところを見返せます。",
    tip: "同じポーズにならなくても、その日の自然な姿を今年の記録にできます。",
  },
  {
    heading: "記念写真のあとに、くつろぐ姿も",
    body: "誕生日の記念写真に加えて、お昼寝や好きなおもちゃのそばで過ごす一枚も残します。寝顔、前足、毛のくせなど、ご家族が好きなところを選ぶと写真に変化がつきます。",
    tip: "誕生日当日の写真を一枚選び、その年の普段の写真と組み合わせるのもひとつの残し方です。",
  },
] as const;

const faqs = [
  [
    "愛犬の誕生日写真はスマホでも撮れますか？",
    "はい。明るい場所で、愛犬の目線に合わせて撮るところから試せます。機種ごとにピントや明るさ調整の操作が異なるため、撮った写真を拡大して目元が見えるか確かめましょう。",
  ],
  [
    "ケーキや飾り付けがなくても記念写真になりますか？",
    "名前・年齢・撮影日を写真の余白やアルバムに添えるだけでも、その年の記録になります。お気に入りの場所や、普段から一緒に使っているものが写る写真も残せます。",
  ],
  [
    "動いてしまい、同じポーズで撮れません",
    "同じポーズにそろえなくても大丈夫です。くつろぐ姿や、自然にこちらを向いたときを撮ってみましょう。撮った中から表情が見える一枚を選び、今年の写真として残せます。",
  ],
  [
    "誕生日当日に写真を撮れなかった場合は？",
    "前後の日や、その年によく撮っていた普段の写真を選ぶ方法もあります。撮影日と年齢を確認し、実際の日付や場面が分かる言葉と一緒に残しましょう。",
  ],
] as const;

export default function DogBirthdayPhotoPage() {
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
      eyebrow="BIRTHDAY PHOTO GUIDE"
      title={<><span className={styles.titlePhrase}>愛犬の誕生日写真を</span><wbr /><span className={styles.titlePhrase}>おうちで残す</span><wbr /><span className={styles.titlePhrase}>撮り方と構図</span></>}
      lead="窓辺の表情、お気に入りの場所、去年と同じ一枚。スマホで撮れる六つのアイデアから、今年の愛犬らしい写真を残してみませんか。"
      articleClassName={styles.article}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <Link href="/">WAN MEMORY</Link><span aria-hidden="true">/</span><span>愛犬の誕生日写真</span>
      </nav>
      <p className={styles.byline}>編集：WAN MEMORY <span aria-hidden="true">/</span> <Link href="/guides">愛犬の思い出ガイド</Link></p>

      <section className="seo-lead-panel">
        <h2>まずは、明るい場所で目線を合わせて</h2>
        <p>撮影の準備は、窓から光が届く場所を選び、スマホを愛犬の目の高さに下げ、背景を少し整えるところから。撮った写真を一度拡大して、残したい表情が見えるか確認しましょう。</p>
        <p>目線・自然光・普段くつろぐ場所で撮る考え方は、富士フイルムのスマホ撮影ガイドでも紹介されています。<a href="https://fujifilmmall.jp/smartphone-sense-up/pet/">富士フイルムのペット撮影テクニック</a></p>
      </section>

      <nav className="seo-toc" aria-label="この記事の目次">
        <p>この記事の目次</p>
        <ul>
          <li><a href="#ideas">おうちで試せる六つの撮影アイデア</a></li>
          <li><a href="#checklist">撮影前後のチェック</a></li>
          <li><a href="#year-story">一年を五枚で振り返るなら</a></li>
          <li><a href="#faq">よくある質問</a></li>
        </ul>
      </nav>

      <section id="ideas">
        <h2>おうちで試せる、誕生日写真の六つのアイデア</h2>
        <p>全部を撮る必要はありません。今の暮らしに合うものを一つ選び、撮れたら次の一枚を考えてみましょう。</p>
        <ul className={styles.cards}>
          {photoIdeas.map(({ heading, body, tip }) => (
            <li className={styles.card} key={heading}>
              <h3>{heading}</h3>
              <p>{body}</p>
              <p className={styles.tip}>{tip}</p>
            </li>
          ))}
        </ul>
        <p>目元へのピントやペットと同じ目線で撮る方法は、カメラメーカーの解説も参考になります。<a href="https://www.tamron.com/jp/consumer/sp/impression/detail/article-how-to-take-a-photo-of-dogs-cats.html">TAMRONのペット写真の撮り方</a></p>
      </section>

      <section id="checklist">
        <h2>撮る前と、保存する前のチェック</h2>
        <ul className={styles.checklist}>
          <li>スマホのレンズを確認し、画面で目元と毛色が見えるか確かめる。</li>
          <li>背景に何を残すかを決め、名前や年齢を入れる場合は余白も撮る。</li>
          <li>撮った写真を拡大し、ぶれやピントを確認する。</li>
          <li>お気に入りをアルバムにまとめ、名前・年齢・実際の撮影日を添える。</li>
          <li>文字を載せたり切り取ったりする前の、元の写真も保存する。</li>
        </ul>
        <p>写真に添える一言を探している方は、<Link href="/dog-birthday-message">愛犬の誕生日メッセージ例文</Link>をご覧ください。家族に迎えた日のお祝いには、<Link href="/uchinoko-kinenbi-message">うちの子記念日のメッセージ例文</Link>も使えます。</p>
      </section>

      <section id="year-story">
        <h2>一年の思い出を、五枚で振り返るなら</h2>
        <p>誕生日は、その日のお祝いと一緒に、前の誕生日からの一年を見返す機会にもなります。スマホの写真を月ごとに眺め、出来事が浮かぶものを選んでみましょう。</p>
        <ol className={styles.checklist}>
          <li><strong>一年の始まり</strong> — 前の誕生日の頃など、その年の愛犬が分かる一枚。</li>
          <li><strong>いつもの時間</strong> — 毎日の散歩、お昼寝、お気に入りの場所。</li>
          <li><strong>心に残る出来事</strong> — お出かけや、その年に好きになった遊び。</li>
          <li><strong>今のその子らしさ</strong> — 今年よく見せてくれた仕草や表情。</li>
          <li><strong>今回の誕生日</strong> — お祝いの写真と、これから伝えたい一言。</li>
        </ol>
        <p>各写真に「いつ・どこで・何をしていたか」と、思い出すことを一文ずつ添えると、見返す順番を決めやすくなります。五枚すべてを誕生日当日に撮り直す必要はありません。</p>
        <p>動く絵本に残す写真の準備は、<Link href="/dog-photo-guide">物語ごとの写真選びガイド</Link>で詳しく紹介しています。</p>
      </section>

      <GuideStoryOffer location="birthday_photo" heading="誕生日の写真を、家族で見返す物語に。" />

      <section id="faq" className="seo-faq">
        <h2>愛犬の誕生日写真についてよくある質問</h2>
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
