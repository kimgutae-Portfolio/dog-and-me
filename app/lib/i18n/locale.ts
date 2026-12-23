export type CustomerLocale = "ja" | "en";

const customerRoutes = new Set(["/", "/start", "/auth", "/story", "/studio", "/quiz", "/terms", "/privacy", "/legal"]);

export function customerLocale(value: unknown): CustomerLocale {
  return value === "en" ? "en" : "ja";
}

export function customerPath(locale: CustomerLocale, path: string): string {
  const [, pathname, tail] = /^([^?#]*)(.*)$/.exec(path) ?? [];
  if (!pathname) return path;
  const route = pathname === "/en" ? "/" : pathname.startsWith("/en/") ? pathname.slice(3) : pathname;
  if (!customerRoutes.has(route)) return path;
  return (locale === "en" ? route === "/" ? "/en" : `/en${route}` : route) + tail;
}

export function customerPlanName(plan: { name: string; includesWebsite: boolean }, locale: CustomerLocale) {
  return locale === "ja" ? plan.name : plan.includesWebsite ? "Storybook + Website Plan" : "Video Plan";
}
