import type { Metadata } from "next";
import Link from "next/link";
import { DEFAULT_SITE_ORIGIN, SITE_NAME } from "../lib/site";
import styles from "./reading.module.css";

const path = "/pet-loss-inu-ihin";
const url = new URL(path, DEFAULT_SITE_ORIGIN).href;
const title = "愛犬の遺品整理はいつから？ まだ片づけられないときに";
const description = "ペットロスの中で、愛犬の首輪やベッドをいつ片づけるか迷っている方へ。今はそのままにしておくこと、しまう場所だけを変えること、家族に自分の気持ちを伝える言葉を紹介します。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { type: "article", url, title, description, locale: "ja_JP", images: [] },
  twitter: { card: "summary", title, description, images: [] },
};

const article = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: title,
  description,
  mainEntityOfPage: url,
  inLanguage: "ja-JP",
  author: { "@type": "Organization", name: SITE_NAME, url: DEFAULT_SITE_ORIGIN },
};

export default function PetLossBelongings() {
  return (
    <main className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article).replace(/</g, "\\u003c") }} />
      <nav className={styles.nav} aria-label="サイト内のご案内">
        <Link href="/">WAN MEMORY</Link>
        <Link href="/guides">読みもの一覧</Link>
      </nav>
      <article className={styles.reading}>
        <header>
          <p className={styles.label}>愛犬とのお別れのあとに</p>
          <h1>愛犬の遺品整理はいつから？<br />まだ片づけられないときに</h1>
          <p>玄関のフックに、いつものリードが掛かっている。出かけるたびに目に入って、何度か手を伸ばしてみたけれど、今日もそこにある。</p>
          <p>「いつまで、こうしておいていいんだろう」と思って、このページを開いた方もいるかもしれません。</p>
          <p>愛犬のものを片づける日に、決まりはありません。暮らしに差し支えがなければ、リードは今日も、いつものフックに掛けておけます。</p>
        </header>

        <section>
          <h2>四十九日までに、と気になっている方へ</h2>
          <p>四十九日や一周忌を、家族でその子の話をする日にしても、持ち物のことは別の日に考えてかまいません。その日が過ぎたあとも、首輪を玄関に置いておくことはできます。</p>
          <p>反対に、目に入るたびにつらくて、もうしまったという方もいるでしょう。早くしまったことで、一緒に過ごした時間の大切さが変わるわけではありません。</p>
        </section>

        <section>
          <h2>今日は、置き場所だけ変えてみる</h2>
          <p>部屋を少し使いやすくしたい。でも、手放すかどうかまでは決められない。そんな日は、一つだけ動かして、そこで終わりにする方法もあります。</p>
          <dl className={styles.examples}>
            <dt>いつも寝ていたベッド</dt>
            <dd>通り道を空けたいなら、窓辺に少し寄せてみる。上に敷いていた毛布は、たたまずにそのままでも。</dd>
            <dt>首輪やお散歩バッグ</dt>
            <dd>玄関で見るのがつらい日は、靴箱の中の、手の届く棚へ。また手に取りたくなったときに、探さずに済む場所を選びます。</dd>
            <dt>いくつもあるおもちゃ</dt>
            <dd>一つずつ選ぶのが難しければ、かごごと棚に移すだけ。お気に入りを一つに絞る必要もありません。</dd>
          </dl>
          <p>動かしてみて、やっぱり前の場所のほうが落ち着くと思ったら、戻してもいいのです。</p>
        </section>

        <section>
          <h2>家族と、片づけたい時期が違ったら</h2>
          <p>同じベッドを見て、そばに置いておきたい人と、今は目に入らない場所に置きたい人がいるかもしれません。どちらの気持ちもあるとき、こんなふうに話を始められます。</p>
          <blockquote>「私はまだ、この毛布をそばに置いておきたいんだ。リビングから私の部屋に移すのはどうかな」</blockquote>
          <blockquote>「帰ってきたときにリードを見るのが、今は少しつらいんだ。しまう場所を一緒に考えてくれる？」</blockquote>
          <p>話すこと自体が難しいときは、「今は決められないから、手放す前にひと声かけてね」と、短いメモで伝えることもできます。</p>
        </section>

        <section>
          <h2>もう手放したものが、ふと恋しくなったら</h2>
          <p>たとえば、どんなにきれいにベッドを整えても、前足で毛布をくしゃくしゃにしてから、くるんと丸くなっていたこと。</p>
          <p>「あの毛布、いつも端っこだけかじってたね」。そんな一言を家族と交わす日があっても、ひとりでそっと思い出すだけの日があってもいいと思います。</p>
        </section>

        <footer>
          <p>今日、このページを閉じたあと、何も片づけなくても大丈夫です。</p>
        </footer>
      </article>
    </main>
  );
}
