import Link from "next/link";
import { customerPath, type CustomerLocale } from "../lib/i18n/locale";
import type { ReactNode } from "react";
import type { HomeStudioLocation } from "../lib/home-studio";
import styles from "./HomeStudioLink.module.css";

function Paw() {
  return (
    <svg viewBox="0 0 24 23" fill="currentColor" aria-hidden="true">
      <ellipse cx="3.5" cy="9.5" rx="2.7" ry="3.9" transform="rotate(-27 3.5 9.5)" />
      <ellipse cx="8.7" cy="4.5" rx="2.8" ry="4" transform="rotate(-10 8.7 4.5)" />
      <ellipse cx="15.4" cy="4.5" rx="2.8" ry="4" transform="rotate(10 15.4 4.5)" />
      <ellipse cx="20.5" cy="9.5" rx="2.7" ry="3.9" transform="rotate(27 20.5 9.5)" />
      <path d="M12 10c-3.2 0-4.2 2.4-6.5 4.9-3.1 3.3-1.1 7.9 3 7.1 2-.4 2.2-1 3.5-1s1.8.6 3.5 1c4.1.8 6.1-3.8 3-7.1C16.2 12.4 15.2 10 12 10Z" />
    </svg>
  );
}

export function HomeStudioLink({ children, className, location, locale = "ja" }: {
  locale?: CustomerLocale;
  children: ReactNode;
  className?: string;
  location: HomeStudioLocation;
}) {
  const fullTrail = location === "hero" || location === "footer" || location === "gift";
  return (
    <Link
      className={className}
      href={customerPath(locale, `/studio?from=home&entry=${location}`)}
    >
      {children}
      {location !== "mobile_menu" && (
        <span className={fullTrail ? styles.trail : styles.stamp} aria-hidden="true">
          {fullTrail && <><Paw /><Paw /></>}
          <Paw />
        </span>
      )}
    </Link>
  );
}
