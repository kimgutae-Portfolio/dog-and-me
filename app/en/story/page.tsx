import type { Metadata } from "next";
import Link from "next/link";
import { StoryWizard } from "../../story/StoryWizard";
import { APPLICATIONS_OPEN } from "../../lib/site";

export const metadata: Metadata = { title: "Tell us your memories", robots: { index: false, follow: false } };

export default function EnglishStory() {
  return APPLICATIONS_OPEN ? <StoryWizard /> : <main className="wizard-loading">
    <p>We are preparing to accept new requests.</p><Link href="/en/studio">Open your studio</Link>
  </main>;
}
