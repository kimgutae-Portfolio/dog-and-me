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

const path = "/uchinoko-illust";
const title = "うちの子イラストを依頼する方法｜依頼先4つの選び方と頼み方";
const description =
  "愛犬の写真からうちの子イラストを依頼したい方へ。スキルマーケット、SNSの作家さん、写真から作るアプリ、記念品サービスの違いと、依頼前に準備する写真、料金・納期・利用範囲の確認ポイント、そのまま使える依頼文の例を紹介します。";
const image = "/film/moka/04-storybook-autumn.webp";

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
    images: [{ url: image, width: 1672, height: 941, alt: "愛犬のサンプル写真をもとに制作した、モカの水彩タッチの絵本ページ" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

const options = [
  {
    name: "スキルマーケットで依頼する",
    use: "作風を比べて選ぶ",
    fit: "ココナラやSKIMAなどのサービスでは、たくさんの作家さんの作例と料金を一覧で比べられます。アイコン用のかわいいデフォルメから、写真に近い描き込みまで、好みの作風を探したい方に向いています。",
    check: "出品ページの料金に、背景・人物・ペットの追加、修正回数、データの大きさが含まれているかを確認。購入前のメッセージで写真を見せて、描けるかを相談できる場合もあります。",
  },
  {
    name: "SNSで活動する作家さんに直接頼む",
    use: "好きな絵柄が決まっている",
    fit: "InstagramやXで「この人の絵でうちの子を描いてほしい」という作家さんがいるなら、プロフィールに受付状況や依頼方法が書かれていないか確認しましょう。原画やグッズ化に対応している作家さんもいます。",
    check: "受付期間・支払い方法・納期・キャンセル時の扱いを、やり取りの中で文字に残しておくと安心です。受付を明記していない方への依頼は控えましょう。",
  },
  {
    name: "写真から作るアプリ・AIツールを使う",
    use: "すぐに、手軽に",
    fit: "写真を読み込むだけでイラスト風やアニメ風に変換できるアプリもあります。いくつかの雰囲気を試してから、本格的に依頼する作風を決めたいときにも便利です。",
    check: "毛色や模様、目の形がその子らしく再現されるかは写真によって変わります。アップロードした写真の取り扱いや、作った画像を使える範囲は各サービスの規約で確認してください。",
  },
  {
    name: "記念品として仕上げるサービスを選ぶ",
    use: "飾る・見返す形まで",
    fit: "イラストを額装品、フォトブック、動画などの完成した記念品として受け取りたい方に。絵を描くことと、形にすることを一度に頼めます。",
    check: "絵の作り方（手描き・デジタル・AI活用など）、どこまで修正できるか、受け取るのはデータか物品かを確認しましょう。",
  },
] as const;

const faqs = [
  [
    "うちの子イラストの料金相場はどれくらいですか？",
    "作家さんや作風、サイズ、背景や人物の有無によって大きく変わり、数千円から数万円まで幅があります。一枚の金額だけでなく、修正回数、データの大きさ、SNSやグッズへの利用範囲まで含めて比べると、あとから追加料金に驚くことが少なくなります。",
  ],
  [
    "写真は何枚くらい用意すればいいですか？",
    "描いてほしいポーズの写真に加えて、顔が正面から写った写真、毛色や模様が分かる全身の写真があると、その子らしさが伝わりやすくなります。依頼先が指定する枚数や画像サイズを優先してください。",
  ],
  [
    "亡くなった子のイラストも依頼できますか？",
    "多くの依頼先で相談できます。手元にある写真が少なかったり、ぶれていたりしても、複数の写真や「笑うと右の耳だけ立つ」といった特徴の説明を添えることで、描き手に伝わりやすくなります。",
  ],
  [
    "描いてもらったイラストをSNSのアイコンやグッズに使えますか？",
    "利用できる範囲は依頼先によって異なります。アイコン、年賀状、グッズの制作、商用利用などに使いたい場合は、依頼前に伝えて確認しておきましょう。",
  ],
  [
    "WAN MEMORYでは一枚絵のイラストを頼めますか？",
    "一枚絵のみの制作は行っていません。WAN MEMORYは、写真と五つの思い出をもとに、AIを活用した水彩タッチの絵本ページと文章を作り、約40秒の動く絵本にするサービスです。手描きの原画をご希望の場合は、作家さんへの依頼をおすすめします。",
  ],
] as const;

export default function UchinokoIllustPage() {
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
      eyebrow="UCHINOKO ILLUSTRATION GUIDE"
      title={<><span className={styles.titlePhrase}>うちの子イラストを</span><wbr /><span className={styles.titlePhrase}>依頼する方法</span></>}
      lead="スマホの中のお気に入りの一枚を、その子らしいイラストに。依頼先の選び方から、写真の準備、そのまま使える依頼文の例までまとめました。"
      articleClassName={styles.article}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <Link href="/">WAN MEMORY</Link><span aria-hidden="true">/</span><span>うちの子イラストの依頼方法</span>
      </nav>
      <p className={styles.byline}>編集：WAN MEMORY <span aria-hidden="true">/</span> <Link href="/guides">愛犬の思い出ガイド</Link></p>

      <section className={`seo-lead-panel ${styles.answer}`} aria-label="うちの子イラスト依頼のポイント">
        <p className={styles.label}>先に決めておくと、迷いません。</p>
        <h2>どんな絵で、<br />何に使いたい？</h2>
        <p>うちの子イラストの依頼先は、大きく分けて<strong>スキルマーケット、SNSの作家さん、写真から作るアプリ、記念品サービス</strong>の四つです。</p>
        <p>「アイコンにしたい」「部屋に飾りたい」「家族で見返したい」など、使い道を先に決めると、作風・サイズ・受け取り方が自然と絞れます。この記事は人気ランキングではなく、依頼前に確認したいことを整理したガイドです。</p>
      </section>

      <nav className="seo-toc" aria-label="この記事の目次">
        <p>この記事の目次</p>
        <ul>
          <li><a href="#options">うちの子イラストの依頼先、四つの選択肢</a></li>
          <li><a href="#photos">依頼前に用意したい写真</a></li>
          <li><a href="#price">料金・納期・利用範囲の確認</a></li>
          <li><a href="#request">そのまま使える依頼文の例</a></li>
          <li><a href="#storybook">イラストを「物語」として残す方法</a></li>
          <li><a href="#faq">よくある質問</a></li>
        </ul>
      </nav>

      <section id="options">
        <h2>うちの子イラストの依頼先、四つの選択肢</h2>
        <p>どれが正解というより、「好きな作風が決まっているか」「いつまでに必要か」「どんな形で受け取りたいか」で向き不向きが変わります。</p>
        <div className={styles.formats}>
          {options.map((option, index) => (
            <article className={styles.format} key={option.name}>
              <header><span className={styles.number}>0{index + 1}</span><div><p className={styles.use}>{option.use}</p><h3>{option.name}</h3></div></header>
              <p>{option.fit}</p>
              <p className={styles.check}><strong>依頼前に確認</strong>{option.check}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="photos">
        <h2>依頼前に用意したい写真</h2>
        <p>描き手はその子に会ったことがありません。写真から「その子らしさ」が伝わるかどうかで、仕上がりの満足度が大きく変わります。</p>
        <ol className="seo-photo-list">
          <li><span>01</span><div><strong>描いてほしいポーズの写真</strong><p>いちばん描いてほしい一枚です。スクリーンショットやSNSから保存した画像より、スマートフォンに残っている元の写真を用意しましょう。</p></div></li>
          <li><span>02</span><div><strong>顔が正面から写った写真</strong><p>目の形や色、鼻まわりの毛の流れは、正面の写真があると伝わりやすくなります。明るい場所で撮った、ぶれていない写真が理想です。</p></div></li>
          <li><span>03</span><div><strong>毛色と模様が分かる全身の写真</strong><p>室内の照明では毛色が実際と違って写ることがあります。自然光で撮った写真があれば添えて、「実際はもう少し明るい茶色」などと言葉でも伝えましょう。</p></div></li>
        </ol>
        <p>写真が少ない場合でも、「しっぽの先だけ白い」「首を右にかしげるのが癖」といった特徴をメモにして添えると、描き手の大きな手がかりになります。写真選びの考え方は<Link href="/dog-photo-guide">写真選びガイド</Link>でも紹介しています。</p>
      </section>

      <section id="price">
        <h2>料金・納期・利用範囲は、ここを見る</h2>
        <h3 className={styles.subheading}>料金は「何が含まれるか」で比べる</h3>
        <p>同じ一枚でも、背景を描くか、家族も一緒に描くか、ペットを何頭描くかで料金が変わります。表示価格に含まれる範囲と、追加料金がかかる条件を確認しましょう。</p>
        <h3 className={styles.subheading}>修正の回数とタイミング</h3>
        <p>ラフ（下書き）の段階で確認できるか、完成後に何回まで修正できるかは依頼先ごとに違います。目や毛色など、譲れない点は最初の依頼で伝えておくのがおすすめです。</p>
        <h3 className={styles.subheading}>納期は「依頼が確定してから」が多い</h3>
        <p>誕生日や記念日に間に合わせたい場合は、やり取りや修正の時間も含めて余裕をもって依頼しましょう。人気の作家さんは受付から着手まで時間がかかることもあります。</p>
        <h3 className={styles.subheading}>使い道を先に伝える</h3>
        <p>SNSのアイコン、年賀状、グッズの制作など、どこに使うかで必要な画像サイズや許可の範囲が変わります。印刷したい場合は、データの大きさも確認しておきましょう。</p>
      </section>

      <section id="request">
        <h2>そのまま使える、うちの子イラストの依頼文</h2>
        <p>初めて依頼するときは、何を書けばいいか迷うものです。次の例を、うちの子に合わせて書き換えてお使いください。</p>
        <aside className={styles.memo} aria-label="依頼文の例">
          <h3>依頼文の例</h3>
          <p>はじめまして。愛犬（トイプードル・5歳・女の子）のイラストをお願いしたく、ご連絡しました。</p>
          <ul>
            <li>使い道：部屋に飾るのと、SNSのアイコンに使いたいです</li>
            <li>描いてほしい写真：1枚目の、お散歩中に振り返った写真です</li>
            <li>特徴：毛色は写真より少し明るいアプリコットで、右耳の先だけ色が濃いです</li>
            <li>背景：なし（または、いつもの公園の雰囲気で）</li>
            <li>希望の時期：○月○日の誕生日までに受け取れるとうれしいです</li>
          </ul>
          <p>料金と納期、修正できる範囲を教えていただけますか。どうぞよろしくお願いいたします。</p>
        </aside>
        <p>誕生日に添える言葉は<Link href="/dog-birthday-message">愛犬の誕生日メッセージ例文</Link>、迎えた日のお祝いは<Link href="/uchinoko-kinenbi-message">うちの子記念日のメッセージ例文</Link>にまとめています。</p>
      </section>

      <section id="storybook">
        <h2>一枚の絵ではなく、「物語」として残す方法も</h2>
        <p>お気に入りの一枚を描いてもらうイラストに対して、いくつもの思い出を順番に描いて、一つの物語にする残し方もあります。</p>
        <p>WAN MEMORYは、写真と五つのエピソードをもとに、<strong>AIを活用した水彩タッチの絵と文章</strong>を制作し、確認後に動きを加えた約40秒の「動く絵本」をお届けするサービスです。手描きの原画や、一枚絵だけの制作は行っていません。</p>
        <div className={styles.fitGrid}>
          <div><h3>動く絵本が合う方</h3><ul><li>一枚だけでなく、いくつもの思い出を残したい</li><li>絵と一緒に、その日の出来事や言葉も残したい</li><li>離れて暮らす家族とも同じ作品を見返したい</li></ul></div>
          <div><h3>イラスト依頼が合う方</h3><ul><li>手描きの原画を手元に飾りたい</li><li>特定の作家さんの絵柄で描いてほしい</li><li>アイコンなど、一枚の画像として使いたい</li></ul></div>
        </div>
        <p>動画プランは約40秒の完成映像MP4を¥{formatYen(MEMORY_VIDEO_PRICING.price)}（税込）でお届けします。¥{formatYen(MEMORY_FILM_PRICING.price)}（税込）のプランでは、水彩タッチの絵本ページ5枚、専用ホームページ、うちの子のミニキャラクターとLINEスタンプ8種類もお届けします（LINEでのご利用には、LINE STOREでのスタンプ購入代金が別途必要です）。物語案の確認までは無料で、お支払いは内容をご確認いただいたあとです。</p>
        <p><Link href="/#plans">プランの内容と料金</Link>・<Link href="/legal">納期や販売条件</Link>もあわせてご確認ください。</p>
      </section>

      <GuideWorkExample location="uchinoko_illust_guide_example" />

      <section id="faq" className="seo-faq">
        <h2>うちの子イラストの依頼についてよくある質問</h2>
        {faqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">＋</span></summary><p>{answer}</p></details>)}
      </section>

      <aside className="seo-cta">
        <p>一枚の絵ではなく、うちの子の物語を残したい方へ。</p>
        <h2>まずは、実際の仕上がりを。</h2>
        <div><Link className="button button-primary" href="/film/moka-demo">完成作品を見てみる →</Link><StartStoryLink className="button button-outline" planId="video-only" ctaLocation="uchinoko_illust_bottom">動画プランで制作を始める</StartStoryLink></div>
      </aside>

      <section className={styles.references} aria-label="この記事の参考情報">
        <h2>この記事について</h2>
        <p>WAN MEMORYが、うちの子イラストを依頼する際の確認事項を整理したガイドです。紹介した依頼先やサービスの料金・仕様・納期を保証するものではありません。個別の条件は、各依頼先の案内や規約でご確認ください。</p>
      </section>
      <SeoGuideLinks currentPath={path} />
    </InfoPage>
  );
}
