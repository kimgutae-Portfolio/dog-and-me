"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import styles from "./PhotoAlbum.module.css";

const pages = [
  { title: "雨音を待つ玄関", note: "雨がやむのを、モカと玄関で待ったね。", photo: "06-rainy-entryway", art: "01-storybook-rain", crop: 47, artCrop: 48 },
  { title: "はじめての電車旅", note: "モカと初めて、ふたりで電車に乗った日。", photo: "07-first-train-trip", art: "02-storybook-train", crop: 28, artCrop: 21 },
  { title: "パンの香る朝", note: "パンを焼くと、モカが一番に起きてくる。", photo: "08-bread-morning", art: "03-storybook-bread", crop: 56, artCrop: 54 },
  { title: "銀杏色の散歩道", note: "落ち葉の上だけ、モカは小走りになる。", photo: "09-autumn-ginkgo", art: "04-storybook-autumn", crop: 52, artCrop: 51 },
  { title: "灯りを眺める夕べ", note: "日が暮れると、モカは決まってこの窓辺に。", photo: "10-lantern-evening", art: "05-storybook-lantern", crop: 56, artCrop: 56 },
];
const src = (file: string) => `/film/moka/${file}.webp`;

export function PhotoAlbum() {
  const [{ index, direction }, setPage] = useState({ index: 3, direction: 0 });
  const start = useRef<{ x: number; y: number } | null>(null);
  const turn = (step: number) => {
    if (!step) return;
    setPage(current => ({
      index: (current.index + step + pages.length) % pages.length,
      direction: Math.sign(step),
    }));
  };
  const page = pages[index];

  return (
    <div className={styles.album} role="region" aria-label="モカの写真と水彩画を見比べる">
      <div className={styles.book} data-turn={direction}
        onTouchStart={e => {
          const touch = e.touches[0];
          start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={e => {
          if (!start.current) return;
          const dx = e.changedTouches[0].clientX - start.current.x;
          const dy = e.changedTouches[0].clientY - start.current.y;
          if (Math.abs(dx) > Math.max(32, Math.abs(dy) * 1.3)) turn(dx > 0 ? -1 : 1);
          start.current = null;
        }}
      >
        {(["photo", "art"] as const).map(side => {
          const photo = side === "photo";
          const label = photo ? "元の写真" : "動画の水彩画";
          return (
            <figure className={styles.page} key={page.photo + side}>
              <div className={styles.print}>
                <Image src={src(page[side])} alt={`モカ「${page.title}」の${label}`} fill
                  sizes="(max-width: 800px) 45vw, (max-width: 1440px) 26vw, 400px"
                  style={{ objectPosition: `${photo ? page.crop : page.artCrop}% center` }} />
              </div>
              <figcaption>
                <span aria-hidden="true">{String(index * 2 + (photo ? 1 : 2)).padStart(2, "0")}</span>
                {label}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <div className={styles.controls} role="group" aria-label="場面を選ぶ">
        <button type="button" aria-label="前の場面" onClick={() => turn(-1)}><span>前へ</span></button>
        {pages.map((entry, i) => (
          <button type="button" key={entry.photo} aria-label={entry.title} aria-pressed={i === index} onClick={() => turn(i - index)}>
            <Image src={src(entry.photo)} alt="" width={88} height={68} sizes="60px" />
          </button>
        ))}
        <button type="button" aria-label="次の場面" onClick={() => turn(1)}><span>次へ</span></button>
      </div>
      <p className={styles.caption} aria-live="polite" aria-atomic="true">
        {page.note}
      </p>
    </div>
  );
}
