"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { customerPath, type CustomerLocale } from "../lib/i18n/locale";

export function CustomerLanguageLink({ to }: { to: CustomerLocale }) {
  const pathname = usePathname();
  const router = useRouter();
  const href = customerPath(to, pathname);
  return (
    <Link
      className="customer-language-link"
      href={href}
      hrefLang={to}
      lang={to}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const query = new URLSearchParams(window.location.search);
        query.delete("lang");
        const next = query.get("next");
        if (next) query.set("next", customerPath(to, next));
        const search = query.toString();
        router.push(href + (search ? `?${search}` : "") + window.location.hash);
      }}
    >
      <span className="customer-language-globe" aria-hidden="true" />
      {to === "en" ? "English" : "日本語"}
    </Link>
  );
}
