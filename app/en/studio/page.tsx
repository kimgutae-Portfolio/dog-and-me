import type { Metadata } from "next";
import { Suspense } from "react";
import { StudioClient } from "../../studio/StudioClient";

export const metadata: Metadata = { title: "Your studio", robots: { index: false, follow: false } };

export default function EnglishStudio() {
  return <Suspense fallback={<div className="wizard-loading">Loading your studio…</div>}><StudioClient /></Suspense>;
}
