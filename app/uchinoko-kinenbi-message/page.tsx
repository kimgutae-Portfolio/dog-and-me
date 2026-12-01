import type { Metadata } from "next";
import Link from "next/link";
import { GuideStoryOffer } from "../components/GuideStoryOffer";
import { InfoPage } from "../components/InfoPage";
import { SeoGuideLinks } from "../components/SeoGuideLinks";
import { createGuideStructuredData } from "../lib/seo";
import { DEFAULT_SITE_ORIGIN, SITE_NAME } from "../lib/site";
import styles from "../components/MemoryGuide.module.css";

const path = "/uchinoko-kinenbi-message";
const title = "うちの子記念日のメッセージ例文10選｜愛犬が家族になった日に贈る言葉";
const description =
  "うちの子記念日に愛犬へ贈るメッセージ例文10選。短い一言、1周年、長く一緒に過ごした子への言葉、迎えた頃と今を振り返る文章を紹介。写真やSNSに添える、自分たちらしい言葉の書き方もまとめました。";
const image = "/film/moka/03-storybook-bread.webp";
const imageAlt = "愛犬モカと家で過ごす時間を描いた水彩タッチの絵本の公開サンプル";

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
    images: [{ url: image, width: 1672, height: 941, alt: imageAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [{ url: image, alt: imageAlt }],
  },
};

const groups = [
  {
    id: "short-messages",
    heading: "写真やSNSに添える、短い一言",
    intro: "一枚の写真に添えるなら、名前を呼んで、今日いちばん伝えたい気持ちを一つ。いつもの話し方で書いてみましょう。",
    examples: [
      {
        heading: "家族になってくれたことへのありがとう",
        message: "モカ、うちの子記念日おめでとう。家族になってくれて、ありがとう。",
        tip: "名前を愛犬の名前に置き換えれば、写真アルバムの見出しにも使えます。",
      },
      {
        heading: "普段の暮らしをひと言に",
        message: "帰ると会える。その毎日がうれしいよ。今日は、モカが家族になった日。",
        tip: "帰宅したときの写真や、家でくつろぐ一枚に。その子との日常に合う場面を選びます。",
      },
    ],
  },
  {
    id: "first-anniversary",
    heading: "初めてのうちの子記念日・1周年に",
    intro: "初めて家に来た日から一年。できるようになったことや、一緒に見つけた楽しみを添えると、その年の記録になります。",
    examples: [
      {
        heading: "初めてが多かった一年を振り返る",
        message: "家族になって一年。初めてのお散歩も、お出かけも、一緒に覚えてきたね。これからも、モカの好きな時間を見つけていこう。",
        tip: "「お散歩」「お出かけ」は、実際に一緒に経験した出来事に置き換えてください。",
      },
      {
        heading: "一年前と今の変化を残す",
        message: "一年前は、そっと部屋を見回していたね。今はお気に入りの場所でぐっすり。わが家でくつろぐ姿を見られてうれしいよ。うちの子1周年、おめでとう。",
        tip: "迎えた頃の様子と今の寝姿など、写真に残っている変化を一つずつ選びます。",
      },
    ],
  },
  {
    id: "years-together",
    heading: "何年も一緒に過ごしてきた愛犬へ",
    intro: "年数に加えて、変わらない習慣や今の楽しみを入れてみましょう。これからの言葉も、今の愛犬との暮らしに合わせて選べます。",
    examples: [
      {
        heading: "変わらない仕草を大切に",
        message: "モカが家族になって5年。お散歩の支度をすると玄関で待っている姿は、今も変わらないね。その背中を見るたび、今日も一緒に歩けるのが楽しみになるよ。",
        tip: "「5年」は一緒に暮らした年数です。実年齢と混同しないよう、迎えた年を確認しましょう。",
      },
      {
        heading: "ゆっくり過ごす毎日に",
        message: "今年も、一緒にうちの子記念日を迎えられたね。窓辺でのお昼寝も、ゆっくり歩く帰り道も大切な時間。これからも、モカのペースで過ごそうね。",
        tip: "年齢を入れずに使える例文です。今の愛犬が心地よく過ごしている場面を添えられます。",
      },
    ],
  },
  {
    id: "then-and-now",
    heading: "迎えた日の写真と、今の写真を並べるときに",
    intro: "同じ場所や同じ仕草の写真があれば、変わったところと変わらないところが文章の手がかりになります。写真を見て思い出したことから書き始めてみましょう。",
    examples: [
      {
        heading: "家に来た日の一枚から",
        message: "初めて家に来た日の写真を見返しました。あの日はまだ、お互いを知り始めたばかり。今ではモカの寝る場所も、好きなおもちゃも、自然と思い浮かびます。家族になってくれてありがとう。",
        tip: "思い出せない表情や出来事を補わず、写真から分かることと今知っていることをつなげます。",
      },
      {
        heading: "変わらないお気に入りを見つけて",
        message: "迎えた頃も、今日も、モカはこの窓辺が好き。写真を並べると、一緒に過ごした時間が見えてくるね。また来年も、いつもの場所で一枚残そう。",
        tip: "窓辺は、ソファや散歩道など、二枚の写真に共通する場所に置き換えられます。",
      },
    ],
  },
  {
    id: "family-letter",
    heading: "家族からの手紙・動画の結びに",
    intro: "少し長く書くなら、具体的な思い出から始め、今の気持ちで結びます。動画に載せるときは、一文ずつ画面を分けると読みやすくなります。",
    examples: [
      {
        heading: "家族みんなで思い出す一日",
        message: "モカへ。初めて一緒に出かけた日、帰りの車で眠っていた顔を、家族みんなで覚えています。あれから増えた写真の一枚一枚が、わが家の思い出です。うちの子記念日おめでとう。これからも一緒に、いつもの毎日を重ねようね。",
        tip: "車でのお出かけは一例です。家族が同じように覚えている出来事を一つ選んでください。",
      },
      {
        heading: "短い動画の最後に伝える気持ち",
        message: "あの日、家族になったモカへ。写真の外にも、一緒に笑った時間がたくさんあります。今日もそばにいてくれてありがとう。また一年、モカとの思い出を残していこうね。",
        tip: "名前を呼ぶ一文、お礼の一文、これからの一文に分けると、写真にも重ねやすくなります。",
      },
    ],
  },
] as const;

const faqs = [
  [
    "うちの子記念日には「おめでとう」と「ありがとう」のどちらを書きますか？",
    "どちらも使えます。「うちの子記念日おめでとう」でその日をお祝いし、「家族になってくれてありがとう」で気持ちを添える書き方もできます。普段のご家族の言葉で選んでください。",
  ],
  [
    "うちの子記念日は、誕生日と同じメッセージでよいですか？",
    "同じ感謝の言葉を使えます。うちの子記念日は家族に迎えた日を振り返る機会として、「家族になって一年」「初めて家に来た日」などを添えると、その日の意味が伝わります。年数を書く際は、愛犬の年齢と一緒に暮らした年数を確認しましょう。",
  ],
  [
    "迎えた正確な日付が分からない場合はどう書けばよいですか？",
    "覚えている季節や出来事を手がかりにできます。「この季節になると、家に来た頃を思い出すね」「家族になってくれてありがとう」など、分かっていることを言葉にしましょう。日付を無理に文章に入れなくても大丈夫です。",
  ],
  [
    "記念日当日の写真がなくても、メッセージを残せますか？",
    "残せます。迎えた頃の写真や、今のお気に入りの一枚に、その写真の時期が分かる言葉を添えられます。後日撮影した写真なら「今年のうちの子記念日の思い出として」などと書く方法もあります。",
  ],
] as const;

export default function UchinokoKinenbiMessagePage() {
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
      eyebrow="ANNIVERSARY MESSAGE GUIDE"
      title={<><span className={styles.titlePhrase}>うちの子記念日の</span><wbr /><span className={styles.titlePhrase}>メッセージ例文10選</span></>}
      lead="家族になった日を思い出しながら、愛犬にどんな言葉を贈ろう。写真に添える短い一言から家族の手紙まで、場面に合わせて使える文例をまとめました。"
      articleClassName={styles.article}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <Link href="/">WAN MEMORY</Link><span aria-hidden="true">/</span><span>うちの子記念日のメッセージ</span>
      </nav>
      <p className={styles.byline}>編集：WAN MEMORY <Link href="/guides">愛犬の思い出ガイド</Link></p>

      <section className="seo-lead-panel" aria-labelledby="quick-answer">
        <p className={styles.label}>まずは、一番伝えたい気持ちから。</p>
        <h2 id="quick-answer">「家族になってくれて、ありがとう。」</h2>
        <p>短く書くなら、「モカ、うちの子記念日おめでとう。家族になってくれて、ありがとう。」のように、名前・お祝い・気持ちを並べてみましょう。ここに、その子らしい思い出を一つ添えても素敵です。</p>
        <p>「うちの子記念日」は、ご家族が愛犬を迎えた日をお祝いするときに使われる呼び方です。迎えた頃と今を思い出しながら、愛犬の年齢と一緒に暮らした年数を確かめて言葉にします。</p>
      </section>

      <nav className="seo-toc" aria-label="この記事の目次">
        <p>この記事の目次</p>
        <ul>
          {groups.map(({ id, heading }) => <li key={id}><a href={`#${id}`}>{heading}</a></li>)}
          <li><a href="#writing">自分たちらしい文章にするコツ</a></li>
          <li><a href="#faq">よくある質問</a></li>
        </ul>
      </nav>

      <p className={styles.note}>以下はWAN MEMORYのオリジナル文例です。名前・年数・出来事を、愛犬との実際の思い出に置き換えてお使いください。</p>

      {groups.map(({ id, heading, intro, examples }) => (
        <section id={id} key={id}>
          <h2>{heading}</h2>
          <p>{intro}</p>
          <div className={styles.cards}>
            {examples.map((example) => (
              <article className={styles.card} key={example.heading}>
                <h3>{example.heading}</h3>
                <p className={styles.message}>{example.message}</p>
                <p className={styles.tip}>{example.tip}</p>
              </article>
            ))}
          </div>
        </section>
      ))}

      <GuideStoryOffer location="anniversary_message" heading="家族になった日の言葉を、動く絵本に。" />

      <section id="writing">
        <h2>例文から、自分たちらしい文章にするコツ</h2>
        <ol className={styles.checklist}>
          <li><strong>写真を見て思い出すことを一つ選ぶ</strong><p>「大好き」に加えて、「散歩から帰ると、この場所で眠るね」など、いつもの様子を書きます。迎えた頃の記憶が曖昧なら、今の写真から考えても大丈夫です。</p></li>
          <li><strong>年齢と、一緒に暮らした年数を確かめる</strong><p>「3歳」と「うちの子3周年」は、迎えた時期によって異なります。「家族になって3年」と書くと、一緒に過ごした時間を伝えられます。正確な年数が分からなければ、数字を入れない書き方を選べます。</p></li>
          <li><strong>使う場所に合わせて、長さを調整する</strong><p>SNSには写真の説明も添え、アルバムには撮影時期とひと言を。動画では顔を隠さない位置に短く区切って載せ、スマートフォンで読み切れるか確認しましょう。</p></li>
        </ol>
        <p>日付が分からない場合は、覚えている季節や家に来た頃の出来事を手がかりに、ご家族で振り返る機会を作れます。「春に初めて一緒に歩いたね」など、覚えている範囲の言葉で残してみてください。</p>
      </section>

      <aside className={styles.related} aria-label="お祝いの言葉と記念品の関連ガイド">
        <h2>ほかのお祝いの言葉・記念品も探す</h2>
        <p>誕生日のお祝いには、<Link href="/dog-birthday-message">愛犬の誕生日メッセージ例文</Link>、英語の一言を添えるなら<Link href="/dog-birthday-message-english">英語の誕生日メッセージと和訳</Link>もご覧ください。</p>
        <p>言葉と一緒に贈るものを選ぶ方には、<Link href="/uchinoko-kinenbi-douga">うちの子記念日のプレゼントガイド</Link>で写真や思い出の残し方を紹介しています。</p>
      </aside>

      <section id="faq" className="seo-faq">
        <h2>うちの子記念日のメッセージについてよくある質問</h2>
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
