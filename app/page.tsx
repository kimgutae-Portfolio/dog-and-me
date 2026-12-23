import { QuizInvite } from "./quiz/QuizInvite";
import styles from "./Home.module.css";
import { GiftIdeas } from "./components/GiftIdeas";
import { PhotoAlbum } from "./components/PhotoAlbum";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { LivePriceCard } from "./components/LivePriceCard";
import { MobileStickyCta } from "./components/MobileStickyCta";
import { HomeStudioLink } from "./components/HomeStudioLink";
import { HomeFilmPreview } from "./components/HomeFilmPreview";
import { HomeReviews } from "./components/HomeReviews";
import { HomeWorks } from "./components/HomeWorks";
import { formatYen, getMemoryPlan, MEMORY_FILM_PRICING, MEMORY_VIDEO_PRICING } from "./lib/pricing";
import {
  APPLICATIONS_OPEN,
  PRELAUNCH_COPY,
  PRELAUNCH_CTA,
  PRELAUNCH_TITLE,
  SITE_DESCRIPTION,
  SITE_NAME,
  BUSINESS_NAME,
  BUSINESS_OPERATOR,
  SUPPORT_EMAIL,
  INSTAGRAM_URL,
} from "./lib/site";
import { getRequestOrigin } from "./lib/site-server";

// `absolute` because the root layout's title template only applies to child
// segments — a bare string here would render without the brand name, unlike
// every other page on the site.
export const metadata: Metadata = {
  title: { absolute: `愛犬の動く絵本と専用ホームページ制作｜${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/", languages: { ja: "/", en: "/en" } },
};

const productionSteps = [
  ["覚えていることを、ひとつずつ", "短い一言と、その日の写真1枚から始められます。途中保存しながら、あとで5つまでゆっくり追加できます。"],
  ["二つの物語案を受け取る", "担当者が写真とお話を読み、つながり方の異なる二つのあらすじをご提案します。"],
  ["1案を選び、そのまま決済する", "選んだ物語、確定料金、予定納期、キャンセル条件を確認すると、そのままカードでお支払いいただけます。"],
  ["絵本ページと文章を確認する", "全場面の絵と、その場面に入る短い文章を先にお見せします。絵本ページは合計2場面まで修正できます。"],
  ["小さな動きを加える", "承認された5枚の絵に、その場面らしい小さな動きを加えて一冊の物語につなぎます。"],
  ["動く絵本を確認する", "BGMと文章を含む約40秒の映像をご確認いただき、映像は合計1場面まで修正できます。"],
  ["選んだプランで受け取る", "動画プランは完成映像MP4をダウンロード。ホームページ付きプランは、絵本ページと専用ホームページ、写真アルバム、ミニキャラクターも一緒にお届けします。"],
] as const;

const homeFaqs = [
  [
    "どんな作品が届きますか？",
    "愛犬の特徴や表情を水彩・ガッシュの絵で描き、5つの思い出を約40秒の『動く絵本』にまとめます。動画プランは完成映像MP4、ホームページ付きプランは絵本ページ5枚・写真アルバム・ミニキャラクターのある専用ホームページもお届けします。",
  ],
  [
    "写真は何枚必要ですか？",
    "物語にしたい思い出を5つ選び、それぞれに同じ場面の写真を1枚ご用意ください。別の表情や背景を補いたい物語だけ、写真を最大3枚まで追加できます。正面・全身・横向きのセットは必要ありません。",
  ],
  [
    "送った写真は変更できますか？",
    "運営者がSTORY SOURCE REVIEWで物語と写真を承認するまでは、制作室から写真を追加・削除できます。承認後に変更が必要になった場合も、担当者が個別に変更を許可すると、決済状況にかかわらず制作室から再び編集できます。変更後は担当者が写真を再確認します。",
  ],
  [
    "写真がそのまま動くのですか？",
    "いいえ。写真とエピソードをもとに、まず一冊分の絵本ページを新しく描きます。お客様に絵と文章をご確認いただいた後、その絵に控えめな動きをつけます。",
  ],
  [
    "愛犬の顔が変わることはありますか？",
    "イラストとして描き直すため、写真との完全な一致は保証できません。ただし、完成した全ページを動画化の前にお見せし、その子らしく感じられるかをご確認いただきます。",
  ],
  [
    "物語案2案とは何ですか？",
    "お預かりした5つの思い出から、出来事をつなぐモチーフや物語の運び方が異なる2つのあらすじをご提案します。お好きな1案を選んでから料金をご案内します。",
  ],
  [
    "ナレーションは入りますか？",
    "標準仕様はナレーションなしです。短い物語の文章を各場面に入れ、BGMと小さな環境音で、声に出しても静かに読んでも楽しめる作品に仕上げます。",
  ],
  [
    "人が写っている写真も送れますか？",
    "はい。ただし完成イラストでは人物をすべて除き、愛犬だけの場面として背景を再構成します。人物で愛犬が隠れている写真は不自然になる場合があるため、愛犬だけがはっきり写った写真を最もおすすめします。",
  ],
  [
    "支払いはいつですか？",
    "相談フォームの送信時には料金は発生しません。写真とお話を確認し、2つの物語案から1案を選んでいただいた後、確定料金・納期・キャンセル条件とともにカード決済をご案内します。",
  ],
  [
    "完成までどのくらいかかりますか？",
    "必要な素材とお支払いの確認後、通常3〜5日が目安です。絵本ページの確認や修正期間によって前後する場合があります。",
  ],
  [
    "料金には何が含まれますか？",
    `動画プランは¥${formatYen(MEMORY_VIDEO_PRICING.price)}（税込）で約40秒の完成映像MP4を納品します。¥${formatYen(MEMORY_FILM_PRICING.price)}（税込）のホームページ付きプランには、絵本ページ5枚・専用ホームページ・ミニキャラクター・LINEスタンプ8種類も含まれます。両プランにBGM・字幕、絵本と文章2場面・確認映像1場面の修正が含まれます。`,
  ],
  [
    "専用ものがたりサイトは、いつまで見られますか？",
    "ホームページ付きプランの専用サイトには公開期限や追加の月額料金はありません。専用URLからいつでも見返せます。",
  ],
  [
    "完成後も写真を追加できますか？",
    "ホームページ付きプランでは、専用サイトのアルバムに完成後の新しい写真を追加できます。写真は1枚20MBまで、一度に50枚まで追加できます。",
  ],
] as const;

export default async function Home() {
  const origin = await getRequestOrigin();
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      url: origin,
      name: SITE_NAME,
      alternateName: "ワンメモリー",
      description: SITE_DESCRIPTION,
      inLanguage: "ja-JP",
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${origin}/#organization`,
      name: BUSINESS_NAME,
      legalName: BUSINESS_OPERATOR,
      url: origin,
      email: SUPPORT_EMAIL,
      description: SITE_DESCRIPTION,
      sameAs: [INSTAGRAM_URL],
    },
    {
      "@context": "https://schema.org",
      "@type": "Service",
      "@id": `${origin}/#moving-storybook-service`,
      name: "愛犬の動く絵本・専用ホームページ制作",
      serviceType: "愛犬の写真からつくるオーダーメイド動く絵本・専用ホームページ",
      description: SITE_DESCRIPTION,
      url: `${origin}/#plans`,
      image: `${origin}/og.png`,
      provider: { "@id": `${origin}/#organization` },
      areaServed: { "@type": "Country", name: "日本" },
      availableLanguage: ["ja", "en"],
      ...(APPLICATIONS_OPEN
        ? {
            offers: [MEMORY_VIDEO_PRICING, MEMORY_FILM_PRICING].map((pricing) => ({
              "@type": "Offer",
              name: getMemoryPlan(pricing.planId).name,
              price: pricing.price,
              priceCurrency: "JPY",
              availability: "https://schema.org/InStock",
              url: `${origin}/#plans`,
            })),
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: homeFaqs.map(([question, answer]) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ];

  return (
    <main className={styles.home}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader />
      <MobileStickyCta />

      <section className={styles.cover} aria-labelledby="hero-title">
        <div className={styles.spread}>
          <div className={styles.intro}>
            <h1 id="hero-title">愛犬の写真が、<br />水彩アニメに。</h1>
            <p>写真5枚と、あなたの思い出から。<br />スマホに保存できる約40秒の動画をつくります。</p>
          </div>
          <HomeFilmPreview />
          <div className={styles.offer}>
            <p className={styles.price}>動画プラン <strong>{formatYen(MEMORY_VIDEO_PRICING.price)}<span>円</span></strong>（税込）</p>
            <div className={styles.actions} data-home-actions>
              {APPLICATIONS_OPEN ? (
                <HomeStudioLink className={styles.primary} location="hero">
                  制作室を見る
                </HomeStudioLink>
              ) : <span>{PRELAUNCH_CTA}</span>}
              <a className={styles.compare} href="#story-preview">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <circle cx="8" cy="9.5" r="1.7" />
                  <path d="m3 18 5-5 3 3 5-6 6 7" />
                </svg>
                写真と比べる
              </a>
            </div>
            <p className={styles.note}>
              {APPLICATIONS_OPEN ? "登録せずに見られます。物語案の確認まで無料です。" : PRELAUNCH_TITLE}
            </p>
          </div>
        </div>
      </section>

      <HomeWorks />
      <GiftIdeas />
      <QuizInvite locale="ja" />

      <section className={styles.comparison} id="story-preview" aria-labelledby="comparison-title">
        <div className={styles.spread}>
          <div>
            <h2 id="comparison-title">写真から、<br className={styles.wide} />動画の一場面へ。</h2>
            <p>モカの写真と、動画のために描いた水彩画です。<br className={styles.wide} />毛色や表情を見ながら一枚ずつ描き、<br className={styles.wide} />しぐさや背景に動きを加えます。</p>
            <p>5つの場面に音楽と字幕を添えて、<br className={styles.wide} />1本の動画（MP4）でお届けします。</p>
          </div>
          <PhotoAlbum />
        </div>
      </section>

      <HomeReviews />

      <section className={styles.feature} aria-labelledby="website-title">
        <div className="shell">
          <Image src="/film/moka/05-storybook-lantern.webp" width={900} height={507}
            sizes="(max-width: 760px) 100vw, 50vw" alt="窓辺で灯りを眺めるモカの絵本ページ" />
          <div>
            <p className={styles.label}>ホームページ付きプラン</p>
            <h2 id="website-title">家族でひらける、<br />うちの子のアルバム。</h2>
            <p>動く絵本と5枚の水彩画を、愛犬専用のホームページに。完成後も写真を追加でき、ご家族にはURLを送るだけで共有できます。</p>
            <Link href="/film/moka-demo">モカの完成サイトを見る</Link>
            <details id="line-stickers">
              <summary>特典のLINEスタンプ8種類を見る</summary>
              <Image src="/film/moka/line-stickers-preview-v2.png" alt="モカのLINEスタンプ8種類"
                width={1536} height={1024} sizes="(max-width: 760px) 90vw, 450px" />
              <p>追加の制作料金はかかりません。LINEでの利用には別途LINE STOREでの購入が必要です。文言指定・個別修正は含まれません。</p>
            </details>
          </div>
        </div>
      </section>

      <section className="process-section section" id="flow">
        <div className="shell">
          <div className="process-head">
            <h2>ご相談からお届けまで。</h2>
            <p>まずは写真と思い出を。物語案と料金に納得してから、ご注文いただけます。</p>
          </div>
          <ol className="process-list process-overview" aria-label="ご相談からお届けまでの3ステップ">
            {[
              ["01", "写真と思い出を送る", "お名前を入力し、無料登録。写真とお話は一つずつ、途中保存しながら準備できます。"],
              ["02", "物語案を選んで、お支払い", "二つの物語案からお好きな1案を。料金・納期・条件を確認してから、カードで決済します。"],
              ["03", "作品を確認して、受け取る", "絵と映像を順番に確認。動画プランはMP4を保存、ホームページ付きプランは専用サイトでも楽しめます。"],
            ].map(([number, title, copy]) => (
              <li key={number}>
                <span className="process-number">{number}</span>
                <div className="process-rule" aria-hidden="true" />
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </li>
            ))}
          </ol>
          <details className="process-details">
            <summary>制作・確認の詳しい流れを見る <span aria-hidden="true">＋</span></summary>
            <ol className="process-list process-detail-list" aria-label="制作と確認の詳しい7ステップ">
              {productionSteps.map(([title, copy], index) => (
                <li key={title}>
                  <span className="process-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="process-rule" aria-hidden="true" />
                  <div><h3>{title}</h3><p>{copy}</p></div>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </section>

      <section className="pricing-section section" id="plans">
        <div className="shell">
          <div className="pricing-heading">
            <div>
              <h2>2つの制作プラン</h2>
            </div>
            <p>完成映像を保存する動画プランと、写真を増やせるホームページ付きプラン。どちらも5つの思い出を約40秒の物語にします。</p>
          </div>
          <div className="pricing-grid pricing-grid-plans">
            <LivePriceCard planId="video-only" />
            <LivePriceCard planId="memory-film" />
          </div>
        </div>
      </section>

      <section className="faq-section section" id="faq">
        <div className="shell faq-grid">
          <div>
            <h2>よくあるご質問</h2>
            <p className="faq-lead">
              写真が少なくても、まだ物語がまとまっていなくても大丈夫です。
            </p>
          </div>
          <div className="faq-list">
            {homeFaqs.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <span aria-hidden="true">＋</span>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="final-cta">
        <div className="shell">
          <h2>最初の一枚は、<br className={styles.narrow} />どの写真にしますか。</h2>
          <p>{APPLICATIONS_OPEN ? "制作室で、写真の準備からお届けまでの流れをご覧ください。" : PRELAUNCH_COPY}</p>
          {APPLICATIONS_OPEN ? (
            <HomeStudioLink className={styles.primary} location="footer">制作室を見る</HomeStudioLink>
          ) : <span>{PRELAUNCH_CTA}</span>}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
