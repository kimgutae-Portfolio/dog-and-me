"use client";

import { useEffect, useState } from "react";
import { formatYen, MEMORY_VIDEO_PRICING } from "../lib/pricing";
import { APPLICATIONS_OPEN, PRELAUNCH_CTA } from "../lib/site";
import { HomeStudioLink } from "./HomeStudioLink";

export function MobileStickyCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const finalSection = document.querySelector(".final-cta");
    const giftButton = document.querySelector("[data-gift-actions] a");
    const heroButton = document.querySelector("[data-home-actions] a");
    const update = () => {
      const heroRect = heroButton?.getBoundingClientRect();
      const heroButtonVisible = heroRect
        ? heroRect.top >= 0 && heroRect.bottom <= window.innerHeight
        : window.scrollY <= window.innerHeight * 0.72;
      const finalSectionVisible = finalSection
        ? finalSection.getBoundingClientRect().top < window.innerHeight * 0.9
        : false;
      const giftRect = giftButton?.getBoundingClientRect();
      const giftVisible = giftRect && giftRect.top < window.innerHeight && giftRect.bottom > 0;
      setVisible(!heroButtonVisible && !giftVisible && !finalSectionVisible);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <aside
      className={visible ? "mobile-sticky-cta visible" : "mobile-sticky-cta"}
      aria-label="制作室へのご案内"
      inert={!visible}
    >
      <div>
        <p>
          {APPLICATIONS_OPEN
            ? "物語案の確認まで無料"
            : "COMING SOON"}
        </p>
        <strong>
          {APPLICATIONS_OPEN ? (
            <>
              ¥{formatYen(MEMORY_VIDEO_PRICING.price)}
              <span>（税込・動画プラン）</span>
            </>
          ) : (
            PRELAUNCH_CTA
          )}
        </strong>
      </div>
      {APPLICATIONS_OPEN && (
        <HomeStudioLink className="button button-cream" location="mobile_bar">
          制作室を見る
        </HomeStudioLink>
      )}
    </aside>
  );
}
