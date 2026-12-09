import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { LivePriceCard } from "./components/LivePriceCard";
import { MobileStickyCta } from "./components/MobileStickyCta";
import { StartStoryLink } from "./components/StartStoryLink";
import { HomeStoryMotion } from "./components/HomeStoryMotion";
import { HomeFilmPreview } from "./components/HomeFilmPreview";
import { HomeReviews } from "./components/HomeReviews";
import { HomeWorks } from "./components/HomeWorks";
import { HeroMobileScene } from "./components/HeroMobileScene";
import { ScrollHangingDog } from "./components/ScrollHangingDog";
import {
  HomeLineContact,
  HomeLineContactLink,
} from "./components/HomeLineContact";
import { MiruBeforeAfter } from "./components/MiruBeforeAfter";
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

const storyPages = [
  {
    number: "01",
    label: "雨音を待つ玄関",
    sentence: "雨の日も、扉の向こうを静かに待っていた。",
    image: "/film/moka/01-storybook-rain.webp",
    original: "/film/moka/06-rainy-entryway.webp",
  },
  {
    number: "02",
    label: "はじめての電車旅",
    sentence: "小さな駅で、知らない景色が動きはじめた。",
    image: "/film/moka/02-storybook-train.webp",
    original: "/film/moka/07-first-train-trip.webp",
  },
  {
    number: "03",
    label: "パンの香る朝",
    sentence: "いつもの朝には、好きな匂いとまなざしがある。",
    image: "/film/moka/03-storybook-bread.webp",
    original: "/film/moka/08-bread-morning.webp",
  },
  {
    number: "04",
    label: "銀杏色の散歩道",
    sentence: "足もといっぱいの秋が、歩くたびに揺れた。",
    image: "/film/moka/04-storybook-autumn.webp",
    original: "/film/moka/09-autumn-ginkgo.webp",
  },
  {
    number: "05",
    label: "灯りを眺める夕べ",
    sentence: "一日の終わりを、やわらかな灯りと分け合った。",
    image: "/film/moka/05-storybook-lantern.webp",
    original: "/film/moka/10-lantern-evening.webp",
  },
] as const;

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
    <main className="storybook-home">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader />
      <ScrollHangingDog />
      <MobileStickyCta />
      <HomeLineContact />
      <HomeStoryMotion />

      <section className="storybook-hero" aria-labelledby="hero-title">
        <Image className="storybook-hero-image" src="/hero-owner-dog-rainy-home.png" alt="" fill priority sizes="100vw" aria-hidden="true" />
        <div className="storybook-hero-wash" aria-hidden="true" />
        <div className="shell storybook-hero-copy">
          {!APPLICATIONS_OPEN && (
            <aside className="prelaunch-status" role="status">
              <span>COMING SOON</span>
              <strong>{PRELAUNCH_TITLE}</strong>
              <p>{PRELAUNCH_COPY}</p>
            </aside>
          )}
          <p className="eyebrow">SEE THE COMPLETE WORK FIRST</p>
          <h1 id="hero-title">
            <span className="storybook-hero-title-intro">
              <span>写真5枚から、</span>
            </span>
            <span className="storybook-hero-title-product">
              <span>愛犬が主人公の、</span><span>動く絵本を。</span>
            </span>
          </h1>
          <p className="storybook-hero-lead">
            <span className="hero-desktop-lead-copy">
            5つの思い出を水彩で描き、約40秒の物語に。
            <br className="desktop-only" />
            動画を保存するプランと、写真を増やせる専用ホームページ付きプランから選べます。
            </span>
            <span className="hero-mobile-lead-copy">写真と思い出から、うちの子の動く絵本を。</span>
          </p>
          <HeroMobileScene />
          <div className="storybook-hero-offer" aria-label="制作プランの価格と内容">
            <ul>
              <li>約40秒の動く絵本</li>
              <li>自分だけの物語とBGM</li>
              <li>ホームページ付きも選べます</li>
            </ul>
            <div className="storybook-hero-offer-price">
              <span>動画プラン</span>
              <strong>
                ¥{formatYen(MEMORY_VIDEO_PRICING.price)}<small>税込</small>
              </strong>
            </div>
            <p><strong>物語案の確認までは無料。</strong>注文・決済は内容を見てからです。</p>
          </div>
          <div className="storybook-hero-actions">
            <Link className="button button-primary storybook-hero-demo-cta" href="/film/moka-demo">
              実際の完成作品を見る <span aria-hidden="true">↗</span>
            </Link>
            {APPLICATIONS_OPEN ? (
              <div className="consultation-action">
                <p className="consultation-steps">お名前 → 無料登録 → 写真と思い出を入力</p>
                <StartStoryLink className="button button-outline" ctaLocation="home_hero" planId="video-only">
                  うちの子の制作相談を始める <span aria-hidden="true">→</span>
                </StartStoryLink>
              </div>
            ) : (
              <span className="button button-prelaunch" aria-disabled="true">{PRELAUNCH_CTA}</span>
            )}
          </div>
          <span className="storybook-hero-note">
            STORYBOOK + WEBSITE SAMPLE · モカと、五つの記憶
          </span>
        </div>
      </section>

      <section className="storybook-film-showcase storybook-complete-experience section" id="sample-film">
        <div className="shell">
          <p className="storybook-mobile-result-kicker">
            <span>01 / COMPLETE WORK</span>
            まず、完成作品をご覧ください。
          </p>
          <div className="storybook-heading">
            <div>
              <p className="eyebrow">
                <span className="storybook-complete-desktop-copy">A COMPLETE MOVING STORYBOOK + A WEBSITE JUST FOR YOUR DOG</span>
                <span className="storybook-complete-mobile-copy">STORYBOOK + WEBSITE</span>
              </p>
              <h2 className="storybook-complete-desktop-copy">
                一冊の物語と、
                <br />
                その子だけの場所を。
              </h2>
              <h2 className="storybook-complete-mobile-copy">
                見て、残して、<br />育てていく。
              </h2>
            </div>
            <p className="storybook-complete-desktop-copy">
              5つの思い出を、水彩で描く一冊の動く絵本に。
              <br />
              約40秒の物語に。ホームページ付きプランでは、絵本ページも一緒にお届けします。
            </p>
            <p className="storybook-complete-mobile-copy">
              覚えている出来事をひとつずつ伺い、5つの場面を一冊の動く絵本に。約40秒の物語としてお届けします。
            </p>
          </div>
          <ul className="storybook-complete-includes" aria-label="ホームページ付きプランに含まれるもの">
            <li><span>01</span><strong>約40秒の動く絵本</strong><small>5つの思い出を一つの物語に</small></li>
            <li><span>02</span><strong>水彩絵本ページ5枚</strong><small>ホームページ付きプランで納品</small></li>
            <li><span>03</span><strong>専用ホームページ</strong><small>ホームページ付きプラン・月額なし</small></li>
            <li><span>04</span><strong>ミニキャラクター</strong><small>ホームページ付きプランでご案内</small></li>
            <li><span>05</span><strong>LINEスタンプ8種類</strong><small>ホームページ付きプランに含みます</small></li>
          </ul>
          <div className="storybook-phone-features">
            <div className="storybook-phone-features-heading">
              <p className="eyebrow">WHAT YOU CAN DO ON YOUR WEBSITE</p>
              <h3>届くホームページを、<br />実際のスマホ画面で。</h3>
              <p>完成した作品を見るだけでなく、その後の写真も増やしながら、ご家族でいつでも見返せます。</p>
            </div>
            <div className="storybook-phone-feature-grid">
              {[
                ["01", "動く絵本をいつでも再生", "約40秒の完成映像と5枚の絵本ページを、専用URLから見返せます。", "/film/moka/05-storybook-lantern.webp", "モカの動く絵本を再生するスマホ画面"],
                ["02", "完成後も写真を追加", "新しい日々の写真をアルバムに追加して、その子の場所を育てていけます。", "/film/moka/09-autumn-ginkgo.webp", "モカの写真アルバムを表示するスマホ画面"],
                ["03", "家族にURLで共有", "アプリのインストールなし。離れているご家族も同じページを開けます。", "/film/moka/02-storybook-train.webp", "モカの専用ホームページを家族と見るスマホ画面"],
              ].map(([number, title, copy, image, alt]) => (
                <article key={number}>
                  <div className="storybook-phone-frame">
                    <div className="storybook-phone-status" aria-hidden="true"><span>9:41</span><i /></div>
                    <div className="storybook-phone-screen">
                      <Image src={image} alt={alt} fill sizes="(max-width: 640px) 58vw, 210px" />
                      <div className="storybook-phone-screen-shade" aria-hidden="true" />
                      <span>MOKA&apos;S WEBSITE</span>
                      <strong>{title}</strong>
                    </div>
                    <div className="storybook-phone-nav" aria-hidden="true"><i /><i /><i /></div>
                  </div>
                  <div className="storybook-phone-feature-copy">
                    <span>{number}</span>
                    <strong>{title}</strong>
                    <p>{copy}</p>
                  </div>
                </article>
              ))}
            </div>
            <Link className="button button-primary storybook-phone-demo-link" href="/film/moka-demo">
              実際の完成ホームページを開く <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="storybook-complete-website">
            <div className="storybook-complete-site-preview" aria-label="モカ専用ホームページのイメージ">
              <div className="storybook-complete-browser-bar" aria-hidden="true">
                <i /><i /><i /><span>MOKA&apos;S OWN WEBSITE</span>
              </div>
              <div className="storybook-complete-site-canvas">
                <Image
                  src="/film/moka/05-storybook-lantern.webp"
                  alt="モカ専用ホームページのメイン画面"
                  fill
                  sizes="(max-width: 900px) 90vw, 52vw"
                />
                <div className="storybook-complete-site-shade" aria-hidden="true" />
                <div className="storybook-complete-site-title">
                  <span>MOKA &amp; FIVE MEMORIES</span>
                  <strong>いつでも会える、<br />モカだけの場所。</strong>
                </div>
                <div className="storybook-complete-site-cards" aria-hidden="true">
                  <div><Image src="/film/moka/02-storybook-train.webp" alt="" width={180} height={110} /><span>STORYBOOK</span></div>
                  <div><Image src="/film/moka/09-autumn-ginkgo.webp" alt="" width={180} height={110} /><span>PHOTO ALBUM</span></div>
                  <div><Image src="/film/moka/03-storybook-bread.webp" alt="" width={180} height={110} /><span>FAMILY LETTER</span></div>
                </div>
                <div className="storybook-complete-site-character" aria-hidden="true">
                  <div>ぼくのページも、<br />できあがるよ。</div>
                  <Image src="/film/moka/character/frames/head-tilt.png" alt="" width={362} height={362} />
                </div>
              </div>
              <HomeFilmPreview />
            </div>
          </div>
        </div>
      </section>

      <HomeReviews />
      <HomeWorks />

      <section className="storybook-preview section" id="story-preview">
        <div className="shell">
          <div className="storybook-heading">
            <div>
              <p className="eyebrow">FIVE MEMORIES OF MOKA</p>
              <h2>
                雨の日も、旅の日も、
                <br />
                モカらしい一ページに。
              </h2>
            </div>
            <p>
              カードを横に送り、中央のつまみを左右に動かすと、
              <br />
              元の写真と描き下ろしたページを見比べられます。
            </p>
          </div>
          <div className="storybook-memory-scroll" aria-label="モカの五つの思い出">
            <ol className="storybook-memory-track">
              {storyPages.map((page) => (
                <li key={page.number}>
                  <figure>
                    <MiruBeforeAfter
                      beforeSrc={page.original}
                      afterSrc={page.image}
                      beforeAlt={`${page.label}の元写真`}
                      afterAlt={`動く絵本「${page.label}」の完成ページ`}
                    />
                    <figcaption>
                      <span>{page.number}</span>
                      <strong>{page.label}</strong>
                    </figcaption>
                  </figure>
                  <blockquote>{page.sentence}</blockquote>
                </li>
              ))}
            </ol>
          </div>
          <p className="storybook-memory-scroll-note">
            <span aria-hidden="true">←</span> 横にスクロールして5つの思い出を見る <span aria-hidden="true">→</span>
          </p>
          <Link
            className="button button-outline storybook-preview-link"
            href="/film/moka-demo"
          >
            モカの作品ページを見る →
          </Link>
        </div>
      </section>

      <section className="storybook-line-stickers section" id="line-stickers">
        <div className="shell">
          <div className="storybook-line-sticker-heading">
            <div>
              <p className="eyebrow">ホームページ付きプランの特典</p>
              <h2>
                物語のキャラクターを、<br />LINEスタンプにも。
              </h2>
            </div>
            <div className="storybook-line-sticker-offer">
              <span>ホームページ付きプラン</span>
              <strong>8種類を制作</strong>
              <small>追加の制作料金なし</small>
            </div>
          </div>
          <div className="storybook-line-sticker-showcase">
            <div className="storybook-line-sticker-preview">
              <Image
                src="/film/moka/line-stickers-preview-v2.png"
                alt="モカのキャラクターから作った、わん付きLINEスタンプ8種類"
                width={1536}
                height={1024}
                sizes="(max-width: 640px) calc(100vw - 36px), 1120px"
              />
            </div>
            <div className="storybook-line-sticker-copy">
              <p>
                ホームページ付きプランでは、専用キャラクターから毎日使いやすい8種類を制作します。
              </p>
              <small>
                LINEで実際に使用する際は、LINE STOREでのスタンプ購入代金が別途必要です。文言指定・個別修正は含まれません。
              </small>
            </div>
          </div>
        </div>
      </section>

      <section className="process-section section" id="flow">
        <div className="shell">
          <p className="eyebrow">HOW YOUR STORYBOOK IS MADE</p>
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
              <p className="eyebrow">制作プラン</p>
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
            <p className="eyebrow">FAQ</p>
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

      <section className="final-cta storybook-final-cta">
        <div className="shell final-cta-inner">
          <p className="eyebrow light">OPEN YOUR STORYBOOK &amp; WEBSITE</p>
          <h2>
            その子の物語と、
            <br />
            これから育つ居場所を。
          </h2>
          <p>
            {APPLICATIONS_OPEN
              ? `動画プラン ¥${formatYen(MEMORY_VIDEO_PRICING.price)} ／ ホームページ付き ¥${formatYen(MEMORY_FILM_PRICING.price)}（いずれも税込）。相談時点では料金は発生しません。`
              : PRELAUNCH_COPY}
          </p>
          <div className="storybook-final-actions">
            {APPLICATIONS_OPEN ? (
              <div className="consultation-action">
                <p className="consultation-steps">お名前 → 無料登録 → 写真と思い出を入力</p>
                <StartStoryLink className="button button-cream" ctaLocation="home_footer">
                  うちの子の制作相談を始める →
                </StartStoryLink>
              </div>
            ) : (
              <span
                className="button button-prelaunch button-prelaunch-light"
                aria-disabled="true"
              >
                {PRELAUNCH_CTA}
              </span>
            )}
            <HomeLineContactLink />
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
