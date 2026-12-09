import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPanel } from "../../auth/AuthPanel";

export const metadata: Metadata = { title: "Sign in or create an account", robots: { index: false, follow: false } };

export default async function EnglishAuth({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  return <Suspense fallback={<div className="wizard-loading">Loading your account…</div>}><AuthPanel initialMode={mode} /></Suspense>;
}
