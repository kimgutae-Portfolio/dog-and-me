import Link from "next/link";

export const guides = [
  [
    "犬との思い出作りアイデア10選",
    "何気ない毎日を、写真と言葉で大切に残す方法",
    "/inu-omoide-zukuri",
  ],
  ["愛犬の成長記録の残し方", "月1枚の定点写真と一言メモで、子犬の頃からの変化を残す", "/dog-growth-record"],
  ["犬連れ旅行の写真の撮り方", "出発から帰宅まで、愛犬との旅を思い出せる5つの場面", "/dog-trip-photos"],
  ["老犬との思い出の残し方", "いつもの表情や仕草を、写真・動画・言葉に残すヒント", "/senior-dog-memories"],
  [
    "ペットロスと愛犬の思い出の残し方",
    "写真・メモリアルグッズ・物語という選択肢",
    "/pet-loss-aiken-omoide",
  ],
  [
    "愛犬の遺品整理はいつから？ まだ片づけられないときに",
    "首輪やベッドの置き場所と、家族に気持ちを伝える言葉",
    "/pet-loss-inu-ihin",
  ],
  [
    "愛犬の誕生日メッセージ例文8選",
    "その子らしい言葉の書き方と、写真・動画への残し方",
    "/dog-birthday-message",
  ],
  [
    "愛犬の誕生日メッセージを英語で",
    "写真・ケーキ・SNSに使える英語の例文と和訳",
    "/dog-birthday-message-english",
  ],
  ["愛犬の誕生日写真をおうちで", "スマホで残す撮り方・構図と、一年を振り返る写真選び", "/dog-birthday-photo"],
  ["うちの子記念日のメッセージ例文10選", "家族になった日、1周年や毎年の記念日に添える言葉", "/uchinoko-kinenbi-message"],
  [
    "愛犬の思い出を残す方法",
    "写真・動画・日記・動く絵本の選び方",
    "/aiken-omoide-douga",
  ],
  [
    "うちの子記念日のプレゼント",
    "記念品の選び方と、動く絵本の準備・納期",
    "/uchinoko-kinenbi-douga",
  ],
  [
    "絵本の写真選び",
    "物語ごとの基準写真と補助写真の準備方法",
    "/dog-photo-guide",
  ],
  [
    "愛犬の写真を動画にする方法",
    "写真選びから構成まで、思い出動画づくりの基本",
    "/aiken-shashin-douga",
  ],
  [
    "愛犬の写真で作るオーダーメイドグッズ",
    "フォトブック・写真小物・動く絵本の選び方",
    "/aiken-photo-goods",
  ],
  [
    "うちの子イラストを依頼する方法",
    "依頼先4つの選び方と、そのまま使える依頼文",
    "/uchinoko-illust",
  ],
  [
    "愛犬家へのプレゼントの選び方",
    "犬を飼っている人が喜ぶ4つのアイデアと確認ポイント",
    "/aikenka-present",
  ],
  [
    "愛犬の写真を整理・保存する方法",
    "増え続ける写真を無理なく残す整理と保存のコツ",
    "/aiken-shashin-seiri",
  ],
] as const;

export function SeoGuideLinks({ currentPath }: { currentPath?: string }) {
  return (
    <nav className="seo-guide-links" aria-label="愛犬の動く絵本ガイド">
      <p><Link href="/guides">愛犬の思い出ガイド一覧 →</Link></p>
      {currentPath && <aside className="guide-author">
        <strong>この記事の制作：WAN MEMORY</strong>
        <p>愛犬の写真とエピソードから、動く絵本と専用ホームページを制作しています。写真選びや思い出の整理に役立つガイドをお届けします。</p>
        <Link href="/contact">制作担当・お問い合わせについて →</Link>
      </aside>}
      <div>
        {guides
          .filter(([, , path]) => path !== currentPath)
          .map(([title, copy, path]) => (
            <Link href={path} key={path}>
              <span>{title}</span>
              <small>{copy}</small>
              <i aria-hidden="true">→</i>
            </Link>
          ))}
      </div>
    </nav>
  );
}
