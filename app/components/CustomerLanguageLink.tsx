"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { customerPath, type CustomerLocale } from "../lib/i18n/locale";

export function CustomerLanguageLink({ to, className }: { to: CustomerLocale; className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const href = customerPath(to, pathname);
  return <Link className={className} href={href} lang={to} onClick={(event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const query = new URLSearchParams(window.location.search);
    query.delete("lang");
    const next = query.get("next");
    if (next) query.set("next", customerPath(to, next));
    const search = query.toString();
    router.push(href + (search ? `?${search}` : "") + window.location.hash);
  }}>{to === "en" ? "English" : "日本語"}</Link>;
}
