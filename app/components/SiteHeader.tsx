"use client";

import { BrandLogo } from "./BrandLogo";
import Link from "next/link";
import { AuthNavLink } from "./AuthNavLink";
import { APPLICATIONS_OPEN, PRELAUNCH_CTA } from "../lib/site";
import { CustomerLanguageLink } from "./CustomerLanguageLink";
import { HomeStudioLink } from "./HomeStudioLink";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label="WAN MEMORY トップへ"><BrandLogo /></Link>
        <nav className="desktop-nav" aria-label="メインナビゲーション">
          <a href="#works">作品を見る</a>
          <a href="#gifts">ギフト</a>
          <Link href="/film/moka-demo">完成サイト例</Link>
          <a href="#flow">制作の流れ</a>
          <a href="#plans">料金プラン</a>
          <a href="#faq">よくある質問</a>
          <AuthNavLink />
        </nav>
        <CustomerLanguageLink to="en" />
        {APPLICATIONS_OPEN ? (
          <HomeStudioLink className="header-cta" location="header">
            制作室を見る
          </HomeStudioLink>
        ) : (
          <span
            className="header-cta header-prelaunch"
            aria-label={PRELAUNCH_CTA}
          >
            現在準備中
          </span>
        )}
        <details className="mobile-nav">
          <summary aria-label="メニューを開閉">
            <span />
            <span />
          </summary>
          <nav aria-label="モバイルナビゲーション" onClick={event => {
            if (event.target instanceof Element && event.target.closest("a")) {
              event.currentTarget.closest("details")?.removeAttribute("open");
            }
          }}>
            <a href="#works">作品を見る</a>
            <a href="#gifts">ギフト</a>
            <Link href="/film/moka-demo">完成サイト例</Link>
            <a href="#flow">制作の流れ</a>
            <a href="#plans">料金プラン</a>
            <a href="#faq">よくある質問</a>
            <AuthNavLink />
            {APPLICATIONS_OPEN ? (
              <HomeStudioLink location="mobile_menu">はじめての方へ・制作室を見る</HomeStudioLink>
            ) : (
              <span className="mobile-prelaunch-link">
                お申し込み受付は準備中
              </span>
            )}
          </nav>
        </details>
      </div>
    </header>
  );
}
