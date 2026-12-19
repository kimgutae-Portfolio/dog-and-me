import type { Metadata } from "next";
import { isMemoryPlanId } from "../../lib/pricing";
import { StoryStart } from "../../start/StoryStart";

export const metadata: Metadata = { title: "Start your story", robots: { index: false, follow: false } };

export default async function EnglishStart({ searchParams }: { searchParams: Promise<{ plan?: string | string[]; purpose?: string }> }) {
  const { plan, purpose } = await searchParams;
  return <StoryStart purposeKey={purpose} initialPlanId={isMemoryPlanId(plan) ? plan : "video-only"} />;
}
