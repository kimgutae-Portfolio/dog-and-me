import type { CustomerLocale } from "../lib/i18n/locale";
import { heroes, type Hero } from "./quiz";

export function drawCard(canvas: HTMLCanvasElement, image: HTMLImageElement, hero: Hero, locale: CustomerLocale, name: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  const { tint, ink } = heroes[hero];
  const { title, lines } = heroes[hero][locale];
  const english = locale === "en";
  const fonts = getComputedStyle(document.documentElement);
  const round = fonts.getPropertyValue("--round");
  const hand = fonts.getPropertyValue("--hand");
  const text = (value: string, y: number, size: number, font = round, width = 930) => {
    ctx.font = (font === hand ? "400 " : "700 ") + size + "px " + font;
    ctx.fillText(value, 540, y, width);
  };

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#fffef9";
  ctx.fillRect(38, 38, 1004, 1274);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(51, 51, 978, 1248);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  text(english ? "M Y   S T O R Y B O O K   D O G" : "う ち の 子 の 物 語", 143, 38);
  // The older film posters include a caption at the bottom. Frame only the illustration.
  const sw = image.naturalWidth;
  const sh = image.naturalHeight * (hero === "dreamer" || hero === "detective" ? 0.794 : 1);
  const cropWidth = sh * 920 / 586;
  ctx.drawImage(image, (sw - cropWidth) / 2, 0, cropWidth, sh, 80, 202, 920, 586);
  ctx.fillStyle = "#172b45";
  text(name || (english ? "My dog" : "うちの子"), 889, 54, hand, 810);
  ctx.fillStyle = ink;
  text(title, 1000, 84, round, 888);
  ctx.fillStyle = "#172b45";
  lines.forEach((line, index) => text(line, 1097 + index * 60, 42));
  ctx.fillStyle = ink;
  text("WAN MEMORY     ·     wanmemory.com" + (english ? "/en" : "") + "/quiz", 1254, 28);
}
