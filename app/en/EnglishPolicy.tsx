import Link from "next/link";
import type { ReactNode } from "react";
import { SUPPORT_EMAIL } from "../lib/site";

export function EnglishPolicy({ title, children }: { title: string; children: ReactNode }) {
  return <main className="info-page">
    <header className="info-header"><div className="shell">
      <Link className="brand" href="/en"><span className="brand-mark" aria-hidden="true">WM</span> WAN MEMORY</Link>
      <Link href="/en">Back to home</Link>
    </div></header>
    <article className="info-shell"><div className="info-title"><h1>{title}</h1></div>
      <div className="info-content">{children}<p>Questions? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p></div>
    </article>
  </main>;
}
