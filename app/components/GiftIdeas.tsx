"use client";

import Image from "next/image";
import { useState } from "react";
import type { CustomerLocale } from "../lib/i18n/locale";
import { APPLICATIONS_OPEN } from "../lib/site";
import { HomeStudioLink } from "./HomeStudioLink";
import styles from "./GiftIdeas.module.css";

const ideas = [
  {
    image: "03-storybook-bread",
    ja: ["ご両親へ", "お母さんの誕生日に", "焼きたてのパンの香りに、モカとふたりで台所へ。", "お母さん、毎朝のお散歩ありがとう。今度は私も早起きして、一緒に歩こうね。"],
    en: ["A parent", "For Mum’s birthday", "Remember how we’d both turn up in the kitchen as soon as the bread was ready?", "Thanks for walking Moka every morning. Next time I’m home, I’ll get up early and come along."],
  },
  {
    image: "02-storybook-train",
    ja: ["パートナーへ", "うちの子記念日に", "あの日の帰り道、駅まで何度も立ち止まったね。", "モカが家族になってから、ふたりのスマホはモカの写真でいっぱい。今年もまた、あの駅から旅をしよう。"],
    en: ["Your partner", "On the day we brought Moka home", "We stopped so many times on the way to the station that day.", "Ever since Moka came home, both our phones have been full of Moka photos. Let’s take another trip from that station this year."],
  },
  {
    image: "05-storybook-lantern",
    ja: ["離れて暮らす家族へ", "久しぶりに声を聞いた夜に", "電話の向こうの声に、モカの耳がぴくっと動いたよ。", "今も夕方になると、いつもの窓辺で外を眺めています。次に帰ってきたら、たっぷり遊んであげてね。"],
    en: ["Family far away", "After a call from home", "Moka’s ears perked up the moment your voice came through the phone.", "Every evening, Moka still sits by that same window. Save some time for a long game of fetch when you come home."],
  },
];

export function GiftIdeas({ locale = "ja" }: { locale?: CustomerLocale }) {
  const [selected, setSelected] = useState(0);
  const english = locale === "en";
  const idea = ideas[selected];
  const [, occasion, memory, message] = idea[locale];

  return (
    <section className={styles.gifts} id="gifts" aria-labelledby="gift-title">
      <div className="shell">
        <div className={styles.heading}>
          <h2 id="gift-title">{english ? "Who would you surprise?" : <>こんな方に、<span>動画の贈り物はいかがですか？</span></>}</h2>
          <p>{english ? "Choose someone to see a memory you could turn into a film." : "贈りたい相手を選んで、思い出に添えるメッセージの例をご覧ください。"}</p>
        </div>
        <div role="group" aria-label={english ? "Choose a recipient" : "贈る相手を選ぶ"} className={styles.options}>
          {ideas.map((item, i) => (
            <button key={item.image} type="button" aria-pressed={i === selected} aria-controls="gift-example"
              onClick={() => setSelected(i)}>{item[locale][0]}</button>
          ))}
        </div>
        <div className={styles.postcard} id="gift-example" aria-live="polite" aria-atomic="true">
          <Image width={900} height={506} sizes="(max-width: 760px) 92vw, 48vw" src={`/film/moka/${idea.image}.webp`} alt="" />
          <div className={styles.letter}>
            <svg viewBox="0 0 60 54" width="56" height="51" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <g transform="rotate(9 30 25)" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 18H48V48H14zM11 12H51V20H11zM28 13V47M34 13V47M31 12C12 13 15-9 31 12C47-9 50 13 31 12Z"/>
                <path d="M19 29q3-4 6 0t-3 8q-7-6-3-8" fill="currentColor" stroke="none"/>
              </g>
            </svg>
            <h3>{occasion}</h3>
            <p>{memory}</p>
            <p>{message}</p>
          </div>
        </div>
        <div className={styles.action} data-gift-actions>
          <p>{english ? "Choose five photos and share the finished video from your phone." : "写真5枚から生まれた動画を、スマホで贈れます。"}</p>
          {APPLICATIONS_OPEN && <HomeStudioLink location="gift" locale={locale} className="button button-primary">
            {english ? "Plan a gift in the studio" : "贈り物の相談をする"}
          </HomeStudioLink>}
        </div>
      </div>
    </section>
  );
}
