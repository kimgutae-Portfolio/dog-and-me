import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "../components/InfoPage";
import { SeoGuideLinks } from "../components/SeoGuideLinks";
import { StartStoryLink } from "../components/StartStoryLink";
import { formatYen, MEMORY_FILM_PRICING, MEMORY_VIDEO_PRICING } from "../lib/pricing";
import { createGuideStructuredData } from "../lib/seo";

const title = "うちの子記念日のプレゼント｜写真と思い出で作る動く絵本";
const description =
  "うちの子記念日のプレゼントを、日常で使うもの・写真で残すもの・家族で楽しむ物語から選ぶヒント。動く絵本の内容や料金をご案内します。必要な素材とお支払いの確認後、通常3〜5日が納期の目安です。";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/uchinoko-kinenbi-douga" },
  openGraph: {
    title: `${title}｜WAN MEMORY`,
    description,
    url: "/uchinoko-kinenbi-douga",
    type: "website",
    locale: "ja_JP",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "うちの子記念日の動く絵本",
      },
    ],
  },
};
const faqs = [
  [
    "記念日の正確な日付が分かりません",
    "季節や当時の年齢など、覚えている範囲で大丈夫です。分からない事実を決めつけず、感情や季節の移ろいとして描きます。",
  ],
  [
    "子犬の頃と今で姿が違います",
    "成長そのものを物語にできます。各時期の写真を思い出に添え、同じ主人公の時間の変化として描き分けます。",
  ],
  [
    "記念日当日の写真がありません",
    "問題ありません。家族になった頃、好きになった場所、今の日常など、写真が残る五つの記憶から物語をご提案できます。",
  ],
] as const;

export default function UchinokoKinenbiPage() {
  const structuredData = createGuideStructuredData({
    path: "/uchinoko-kinenbi-douga",
    title,
    description,
    faqs,
  });
  return (
    <InfoPage
      eyebrow="ANNIVERSARY STORYBOOK"
      title="うちの子記念日に、思い出を残すプレゼント。"
      lead="小さかった頃の不安そうな顔も、今の安心した寝顔も。一年ごとの変化を、一冊のような動く絵本に残します。"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <Link href="/">WAN MEMORY</Link>
        <span aria-hidden="true">/</span>
        <span>うちの子記念日の動く絵本</span>
      </nav>
      <section>
        <h2>うちの子記念日のプレゼント、何を選ぶ？</h2>
        <div className="seo-card-grid">
          <article><strong>愛犬が使うもの</strong><p>お気に入りの遊びに合うおもちゃや、いつもの暮らしで使う品。好みやサイズを確認して選びたい方に向いています。</p></article>
          <article><strong>家に飾るもの</strong><p>写真立てや似顔絵など、毎日目に入る記念品。飾る場所や、ご家族の好きな色・雰囲気を基準に選べます。</p></article>
          <article><strong>家族で見返すもの</strong><p>アルバムや動く絵本は、一緒に過ごした時間を振り返る贈り物。離れて暮らすご家族にも、同じ物語を共有できます。</p></article>
        </div>
      </section>
      <section>
        <h2>動く絵本を贈る前に確認したいこと</h2>
        <ul>
          <li>お届け内容：動画プランは約40秒の動く絵本MP4。ホームページ付きプランは、絵本ページ5枚・専用ホームページ・ミニキャラクター・LINEスタンプ8種類もお届けします。</li>
          <li>準備するもの：五つのエピソードと、それぞれの場面写真。贈り先のご家族が好きな写真を一緒に選ぶ方法もあります。</li>
          <li>納期：必要な素材とお支払いの確認後、通常3〜5日。確認や修正の時間もあるため、希望の記念日を相談時にお伝えください。お急ぎの場合は、申し込み前に納品可能日をご確認ください。</li>
          <li>料金：動画プラン ¥{formatYen(MEMORY_VIDEO_PRICING.price)}、ホームページ付きプラン ¥{formatYen(MEMORY_FILM_PRICING.price)}（いずれも税込）。相談時点では料金は発生せず、物語案と条件を確認してから決済します。</li>
        </ul>
        <Link className="text-link" href="/#plans">料金とプランの詳細を見る →</Link>
      </section>
      <section className="seo-lead-panel">
        <p>
          記念日は、ケーキや飾り付けだけの日ではありません。初めて家に来た時、安心して眠った夜、名前を呼ぶと振り向いた日。そこまでの時間すべてが、そのご家族だけの物語です。
        </p>
      </section>
      <section>
        <h2>物語の構成例</h2>
        <ol className="seo-step-list">
          <li>
            <span>01</span>
            <div>
              <strong>小さな来訪者</strong>
              <p>家族になった日の写真と、その時に感じたことから始めます。</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>家の音を覚える</strong>
              <p>
                お気に入りの場所や、ご家族の生活に慣れていく時間を描きます。
              </p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>一緒に見つけた季節</strong>
              <p>散歩、海、雪など、初めてを重ねた記憶をつなぎます。</p>
            </div>
          </li>
          <li>
            <span>04</span>
            <div>
              <strong>今日も同じ家で</strong>
              <p>今の表情と、ご家族からの短い手紙で物語を閉じます。</p>
            </div>
          </li>
        </ol>
      </section>
      <section>
        <h2>写真の選び方</h2>
        <div className="seo-card-grid">
          <article>
            <strong>家族になった頃</strong>
            <p>小さかった姿や、最初に撮った一枚。</p>
          </article>
          <article>
            <strong>初めての出来事</strong>
            <p>散歩、旅行、季節など、心に残る場面。</p>
          </article>
          <article>
            <strong>今のお気に入り</strong>
            <p>ご家族が「この子らしい」と感じる現在の表情。</p>
          </article>
        </div>
        <Link className="text-link" href="/dog-photo-guide">
          写真選びを詳しく見る →
        </Link>
      </section>
      <section>
        <h2>完成後も、絵本を開ける場所</h2>
        <p>
          ホームページ付きプランは、写真とメッセージをまとめる専用ページもお届けします。検索結果には表示されず、専用URLから何度でも物語を開けます。
        </p>
        <Link className="text-link" href="/film/moka-demo">
          完成ページの表現を見る →
        </Link>
      </section>
      <section>
        <h2>実際にお届けした動く絵本を見る</h2>
        <p>ムアとだいふくの完成映像、ご家族からいただいた感想を公開しています。写真とエピソードがどんな作品になるのか、制作前の参考にご覧ください。</p>
        <Link className="text-link" href="/#reviews">完成映像とご家族のレビューを見る →</Link>
      </section>
      <section className="seo-faq">
        <h2>うちの子記念日の物語について</h2>
        {faqs.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <span aria-hidden="true">＋</span>
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
      <aside className="seo-cta">
        <p>次の記念日に間に合う納期をご案内します。</p>
        <h2>家族になった日から、物語を始める。</h2>
        <div>
          <StartStoryLink className="button button-primary">
            制作を相談する →
          </StartStoryLink>
          <Link className="button button-outline" href="/aiken-omoide-douga">
            動く絵本について見る
          </Link>
        </div>
      </aside>
      <SeoGuideLinks currentPath="/uchinoko-kinenbi-douga" />
    </InfoPage>
  );
}
