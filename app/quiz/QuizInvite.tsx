import Image from "next/image";
import Link from "next/link";
import { customerPath, type CustomerLocale } from "../lib/i18n/locale";
import styles from "./Quiz.module.css";

export function QuizInvite({ locale }: { locale: CustomerLocale }) {
  const en = locale === "en";
  return (
    <section className={styles.invite} aria-labelledby="quiz-title">
      <Image src="/hero-dogs/retriever-husky-seated.webp" alt="" width={512} height={256} unoptimized />
      <div>
        <p>{en ? "Dog personality quiz · 5 questions" : "愛犬の性格診断　全5問"}</p>
        <h2 id="quiz-title">{en ? "Which storybook character is your dog?" : <><span>うちの子が</span><span>絵本の主人公だったら？</span></>}</h2>
        <p>{en ? "Save a watercolor card with your dog’s name. No sign-up needed." : "愛犬の名前入り水彩カードを、登録なしで保存できます。"}</p>
      </div>
      <Link className="button button-primary" href={customerPath(locale, "/quiz")}>
        {en ? "Take the free quiz" : "無料で診断する"}
      </Link>
    </section>
  );
}
