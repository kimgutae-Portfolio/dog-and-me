import { BrandLogo } from "../components/BrandLogo";
import { HomeFilmPreview } from "../components/HomeFilmPreview";
import Link from "next/link";
import { CustomerLanguageLink } from "../components/CustomerLanguageLink";
import { customerPath, type CustomerLocale } from "../lib/i18n/locale";
import { formatYen, MEMORY_VIDEO_PRICING } from "../lib/pricing";
import { APPLICATIONS_OPEN } from "../lib/site";
import styles from "./StudioWelcome.module.css";

export function StudioWelcome({ locale, gift = false, signedIn = false }: { locale: CustomerLocale; gift?: boolean; signedIn?: boolean }) {
  const english = locale === "en";
  const home = customerPath(locale, "/");
  const studio = customerPath(locale, "/studio");
  const login = customerPath(locale, `/auth?${new URLSearchParams({ next: studio })}`);
  const start = customerPath(locale, gift ? "/start?plan=video-only&purpose=gift" : "/start?plan=video-only");

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className="brand" href={home}><BrandLogo /></Link>
        <CustomerLanguageLink to={english ? "ja" : "en"} />
      </header>
      <section className={styles.intro} aria-labelledby="welcome-title">
        <div>
          <h1 id="welcome-title">{gift ? (english ? "A film for someone special" : "動画の贈り物をつくる") : (english ? "Welcome to the studio" : "はじめての制作室")}</h1>
          <p>{gift
            ? (english ? "Choose five photos that bring back a shared memory. We’ll make a watercolor film of about 40 seconds for you to send as a gift." : "大切な方と愛犬の思い出を、写真5枚と一緒にお聞かせください。スマホから贈れる約40秒の水彩アニメに仕上げます。")
            : (english ? "See how five photos and memories become a watercolor film of about 40 seconds." : "写真5枚と思い出を、水彩で描く約40秒の動画に。ご相談からお届けまでの流れをご覧いただけます。")}</p>
          <p className={styles.price}>
            <span>{english ? "Video Plan" : "動画プラン"}</span>
            <strong>¥{formatYen(MEMORY_VIDEO_PRICING.price)}</strong>
            <span>{english ? "tax included" : "税込"}</span>
          </p>
          <p className={styles.terms}>{english ? "Review your story concepts for free. Pay after reviewing the price and delivery estimate." : "物語案の確認まで無料。内容と納期を確認してからお支払いへ進めます。"}</p>
          <div className={styles.actions}>
            {APPLICATIONS_OPEN && <Link className="button button-primary" href={start}>{english ? "Start a free consultation" : "無料で制作相談を始める"}</Link>}
            {signedIn
              ? <Link className={styles.login} href={studio}>{english ? "Go to my studio" : "自分の制作室へ"}</Link>
              : <Link className={styles.login} href={login}>{english ? "Already have an account? Sign in" : "登録済みの方はログイン"}</Link>}
          </div>
        </div>
        <HomeFilmPreview english={english} />
      </section>
      <section className={styles.steps} aria-labelledby="welcome-steps">
        <h2 id="welcome-steps">{english ? "From consultation to delivery" : "制作相談からお届けまで"}</h2>
        <ol>
          <li>{english ? "Share a photo and memory to start. You can add the rest as you go." : "まず、思い出を一つ。写真はあとから追加できます。"}</li>
          <li>{english ? "Choose one of two story concepts. Review the details and pay when you are ready." : "2つの物語案から選び、内容と納期を確認してお支払い。"}</li>
          <li>{english ? "Review the illustrations and film, then download the finished MP4 from your studio." : "絵と映像を確認し、制作室から完成したMP4を保存。"}</li>
        </ol>
      </section>
    </main>
  );
}
