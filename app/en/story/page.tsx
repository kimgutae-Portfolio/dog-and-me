import type { Metadata } from "next";
import Link from "next/link";
import { StoryWizard } from "../../story/StoryWizard";
import { APPLICATIONS_OPEN } from "../../lib/site";

export const metadata: Metadata = { title: "Tell us your memories", robots: { index: false, follow: false } };

export default async function EnglishStory({ searchParams }: { searchParams: Promise<{ plan?: string; purpose?: string }> }) {
  const { plan, purpose } = await searchParams;
  return APPLICATIONS_OPEN ? <StoryWizard plan={plan} purpose={purpose} /> : <main className="wizard-loading">
    <p>We are preparing to accept new requests.</p><Link href="/en/studio">Open your studio</Link>
  </main>;
}
