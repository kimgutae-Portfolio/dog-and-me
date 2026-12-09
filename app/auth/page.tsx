import type { Metadata } from "next";
import { Suspense } from "react";
import { EnglishCustomerView } from "../lib/i18n/CustomerLanguage";
import { AuthPanel } from "./AuthPanel";

export const metadata: Metadata = {
  title: "ログイン・会員登録",
  description: "WAN MEMORYの制作室へログインします。",
  robots: { index: false, follow: false },
};

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ lang?: string; mode?: string }> }) {
  const { lang, mode } = await searchParams;
  const panel = <Suspense fallback={<div className="wizard-loading">{lang === "en" ? "Loading your account…" : "ログイン画面を準備しています…"}</div>}><AuthPanel initialMode={mode} /></Suspense>;
  return lang === "en" ? <EnglishCustomerView>{panel}</EnglishCustomerView> : panel;
}
