"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "../components/BrandLogo";
import { CustomerLanguageLink } from "../components/CustomerLanguageLink";
import { HomeStudioLink } from "../components/HomeStudioLink";
import { customerPath, type CustomerLocale } from "../lib/i18n/locale";
import { trackEvent } from "../lib/analytics";
import { APPLICATIONS_OPEN } from "../lib/site";
import { heroes, questions, quizResult, type Hero } from "./quiz";
import { drawCard } from "./card";
import styles from "./Quiz.module.css";

export function DogQuiz({ locale }: { locale: CustomerLocale }) {
  const en = locale === "en";
  const [answers, setAnswers] = useState<Hero[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = answers.length;
  const question = questions[step];
  const result = quizResult(answers);

  function move(next: Hero[]) {
    setAnswers(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }

  function choose(hero: Hero) {
    const next = [...answers, hero];
    if (!step) trackEvent("quiz_start", { locale });
    if (next.length === questions.length) trackEvent("quiz_complete", { locale });
    move(next);
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className="brand" href={customerPath(locale, "/")}><BrandLogo /></Link>
        <CustomerLanguageLink to={en ? "ja" : "en"} />
      </header>
      <div className={styles.content}>
        <p className={styles.kicker}>{en ? "Dog personality quiz" : "愛犬の性格診断"}</p>
        <h1 tabIndex={-1} ref={heading}>
          {result ? (en ? heroes[result].en.title : heroes[result].ja.title)
            : en ? "Which storybook character is your dog?" : <><span>うちの子が</span><span>絵本の主人公だったら？</span></>}
          {!result && <span className="sr-only">{step + 1} / {questions.length} {question[locale]}</span>}
        </h1>
        {result ? <Result hero={result} locale={locale} reset={() => move([])} /> :
          <div className={styles.spread}>
            <figure className={styles.picture}>
              <Image key={question.picture} src={`/film/moka/${question.picture}.webp`} alt="" width={900} height={506}
                sizes="(max-width: 760px) 90vw, 500px" unoptimized loading="eager" />
              <figcaption>{en ? "Five questions · Free · No sign-up" : "全5問　・　無料　・　登録不要"}</figcaption>
            </figure>
            <section className={styles.question} aria-labelledby="question">
              <div className={styles.progress}>
                <span>Q {step + 1} / {questions.length}</span>
                <div aria-hidden="true">{questions.map((q, i) => <i key={q.picture} data-filled={i <= step} />)}</div>
              </div>
              <h2 id="question">{question[locale]}</h2>
              <div className={styles.answers} key={step}>
                {question.options.map(([hero, ja, english], index) =>
                  <button key={hero} type="button" onClick={() => choose(hero)}>
                    <span aria-hidden="true">{"ABCD"[index]}</span>{en ? english : ja}
                  </button>)}
              </div>
              {step > 0 && <button type="button" className={styles.back} onClick={() => move(answers.slice(0, -1))}>
                {en ? "Previous question" : "ひとつ前の質問に戻る"}
              </button>}
            </section>
          </div>}
        <p className={styles.fine}>{en ? "Just for fun. Your answers and dog's name stay on this device." : "お楽しみ用の診断です。回答とお名前はこの端末の中だけで使います。"}</p>
      </div>
    </main>
  );
}

function Result({ hero, locale, reset }: { hero: Hero; locale: CustomerLocale; reset: () => void }) {
  const en = locale === "en";
  const [name, setName] = useState("");
  const [image, setImage] = useState<HTMLImageElement>();
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  const [card, setCard] = useState<{ url: string; file: File; name: string }>();
  const { title, detail, lines, scene } = heroes[hero][locale];
  const fileName = "wan-memory-" + hero + ".png";

  useEffect(() => {
    let active = true;
    const art = new window.Image();
    art.src = heroes[hero].image;
    Promise.all([art.decode(), document.fonts.ready]).then(() => {
      if (active) setImage(art);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [hero]);

  useEffect(() => {
    if (!image) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    let active = true;
    let url: string | undefined;
    drawCard(canvas, image, hero, locale, name.trim());
    canvas.toBlob(blob => {
      if (!active) return;
      if (!blob) return setFailed(true);
      const file = new File([blob], fileName, { type: blob.type });
      url = URL.createObjectURL(file);
      setCard({ url, file, name });
    }, "image/png");
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [hero, locale, image, name, fileName]);

  async function share() {
    const text = en ? "My dog is " + title + "! Which storybook character is yours?" : "うちの子は「" + title + "」でした。あなたの愛犬が絵本の主人公だったら？";
    const url = new URL(customerPath(locale, "/quiz"), window.location.origin).href;
    try {
      if (navigator.share) {
        const data: ShareData = { text, url };
        if (card && card.name === name && navigator.canShare?.({ files: [card.file] })) {
          data.files = [card.file];
        }
        await navigator.share(data);
      } else {
        await navigator.clipboard.writeText(text + "\n" + url);
        setMessage(en ? "Result and quiz link copied." : "診断結果と診断ページのリンクをコピーしました。");
      }
      trackEvent("quiz_share", { locale });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setMessage(text + " " + url);
    }
  }

  return (
    <section className={styles.result}>
      {failed ? <p>{lines.join(" ")}<br />{en ? "Couldn’t load the card." : "カードを読み込めませんでした。"}</p> :
        card ? <Image width={1080} height={1350} className={styles.card} src={card.url} unoptimized
          alt={[card.name, title, ...lines].join(" ")} /> :
          <div className={styles.card} role="status">{en ? "Drawing your card…" : "カードを作成中…"}</div>}
      <div className={styles.details}>
        <p>{detail}</p>
        {!failed && <label>{en ? "Name on the card (optional)" : "カードに入れる愛犬のお名前（任意）"}
          <input value={name} maxLength={16} autoComplete="off" placeholder={en ? "My dog" : "うちの子"}
            onChange={e => { setName(e.target.value); setMessage(""); }} />
        </label>}
        <div className={styles.actions}>
          {!failed && <a className="button button-primary" download={fileName} href={card?.name === name ? card.url : undefined}
            onClick={() => {
              if (card?.name !== name) return;
              trackEvent("quiz_card_save", { locale });
              setMessage(en ? "If the download doesn’t start, press and hold the card to save it." : "保存できない場合は、カードの画像を長押しして保存してください。");
            }}>
            {en ? "Save card" : "画像を保存"}
          </a>}
          <button type="button" className="button button-outline" onClick={share}>{en ? "Share result" : "結果をシェア"}</button>
        </div>
        {message && <p className={styles.message} role="status">{message}</p>}
        <div className={styles.studio}>
          <h2>{en ? "A photo for your dog’s film" : "この子の動画に選ぶなら、こんな一枚"}</h2>
          <p>{scene}</p>
          {APPLICATIONS_OPEN && <HomeStudioLink location="quiz" locale={locale} className="text-link">
            {en ? "Explore the film studio" : "水彩アニメの制作室を見る"}
          </HomeStudioLink>}
        </div>
        <button type="button" className={styles.back} onClick={reset}>{en ? "Take the quiz again" : "もう一度診断する"}</button>
      </div>
    </section>
  );
}
