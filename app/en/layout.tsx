import type { Metadata } from "next";
import { EnglishCustomerView } from "../lib/i18n/CustomerLanguage";

export const metadata: Metadata = {
  description: "Turn five favorite memories of your dog into a watercolor storybook film.",
  openGraph: { locale: "en_US", siteName: "WAN MEMORY" },
};

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <EnglishCustomerView>{children}</EnglishCustomerView>;
}
