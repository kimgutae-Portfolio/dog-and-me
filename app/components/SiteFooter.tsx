import Link from "next/link";
import {
  APPLICATIONS_OPEN,
  INSTAGRAM_URL,
  SUPPORT_EMAIL,
} from "../lib/site";
import { StartStoryLink } from "./StartStoryLink";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <Link className="brand footer-brand" href="/">
            <span className="brand-mark" aria-hidden="true">
              WM
            </span>
            <span className="brand-type">
              WAN MEMORY<small>STORYBOOK &amp; WEBSITE FOR YOUR DOG</small>
            </span>
          </Link>
          <p>愛犬との時間を、動く絵本と育つホームページに。</p>
        </div>
        <div className="footer-links">
          <div>
            <p>SERVICE</p>
            <Link href="/aiken-omoide-douga">動く絵本＋専用ホームページ</Link>
            <Link href="/uchinoko-kinenbi-douga">うちの子記念日の物語</Link>
            <Link href="/#works">動く絵本の作品動画</Link>
            <Link href="/film/moka-demo">完成サイトを見る</Link>
            <Link href="/#plans">プラン</Link>
            {APPLICATIONS_OPEN ? (
              <StartStoryLink>お申し込み</StartStoryLink>
            ) : (
              <span>お申し込み受付は準備中</span>
            )}
          </div>
          <div>
            <p>SUPPORT</p>
            <Link href="/guides">愛犬の思い出ガイド一覧</Link>
            <Link href="/inu-omoide-zukuri">犬との思い出作りアイデア10選</Link>
            <Link href="/aiken-shashin-seiri">愛犬の写真を整理・保存する方法</Link>
            <Link href="/aiken-shashin-douga">愛犬の写真を動画にする方法</Link>
            <Link href="/aiken-photo-goods">愛犬の写真で作るオーダーメイドグッズ</Link>
            <Link href="/pet-loss-aiken-omoide">ペットロスと愛犬の思い出の残し方</Link>
            <Link href="/dog-photo-guide">絵本の写真選び</Link>
            <Link href="/dog-birthday-message">愛犬の誕生日メッセージ例文8選</Link>
            <Link href="/#faq">よくある質問</Link>
            <Link href="/studio">制作室</Link>
            <Link href="/contact">お問い合わせ</Link>
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WAN MEMORY公式Instagram（新しいタブで開く）"
            >
              Instagram @wanmemory.official ↗
            </a>
          </div>
          <div>
            <p>LEGAL</p>
            <Link href="/terms">利用規約</Link>
            <Link href="/privacy">プライバシーポリシー</Link>
            <Link href="/legal">特定商取引法に基づく表記</Link>
          </div>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© 2026 WAN MEMORY</span>
        <span>Made for every small, precious moment.</span>
      </div>
    </footer>
  );
}
