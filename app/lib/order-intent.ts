// The database's purpose column describes the film format. Keep the customer's
// reason for ordering in the existing story summary, separate from all five scenes.
const intents = {
  daily: "今の毎日を残したい",
  memory: "大切な思い出を残したい",
  gift: "記念日の贈り物にしたい",
} as const;

export const orderIntents = Object.values(intents);
export type OrderIntent = typeof orderIntents[number];

export function orderIntent(value: unknown): OrderIntent | undefined {
  return orderIntents.find((label) => label === value);
}

export function intentFromQuery(value: unknown) {
  return typeof value === "string" && Object.hasOwn(intents, value) ? intents[value as keyof typeof intents] : undefined;
}

export function intentKey(intent?: OrderIntent) {
  return Object.keys(intents).find((key) => intentFromQuery(key) === intent);
}

export function storyDestination(plan?: string, intent?: OrderIntent) {
  const query = new URLSearchParams();
  if (plan) query.set("plan", plan);
  const key = intentKey(intent);
  if (key) query.set("purpose", key);
  return query.size ? `/story?${query}` : "/story";
}

const prefix = "制作の目的：";
export function orderSummary(summary: string, intent?: OrderIntent) {
  return intent ? `${prefix}${intent}\n\n${summary}` : summary;
}

export function orderPurpose(order: { favorite_memory: string | null; purpose: string }) {
  const summary = order.favorite_memory;
  if (!summary?.startsWith(prefix)) return order.purpose;
  return orderIntent(summary.slice(prefix.length).split("\n", 1)[0]) ?? order.purpose;
}
