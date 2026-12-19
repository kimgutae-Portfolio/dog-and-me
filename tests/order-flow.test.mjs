import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { safeAuthNext } from "../app/lib/auth-navigation.ts";
import { customerPath } from "../app/lib/i18n/locale.ts";
import { intentFromQuery, orderIntents, orderPurpose, orderSummary, storyDestination } from "../app/lib/order-intent.ts";
import { CONSENT_VERSIONS } from "../app/lib/consent.ts";

test("all order purposes survive signup, language changes and order summaries", () => {
  for (const plan of ["video-only", "memory-film"]) {
    for (const purpose of orderIntents) {
      const next = customerPath("en", storyDestination(plan, purpose));
      const login = new URL("/en/auth", "https://example.invalid");
      login.searchParams.set("next", next);
      const safe = safeAuthNext(new URL(login.href).searchParams.get("next"));
      assert.equal(safe, next);
      assert.equal(customerPath("ja", safe), storyDestination(plan, purpose));
      const query = new URL(safe, login).searchParams;
      assert.equal(query.get("plan"), plan);
      assert.equal(intentFromQuery(query.get("purpose")), purpose);
      const summary = "1. Beach\nA walk\n\n2. Home\nBreakfast";
      const favorite_memory = orderSummary(summary, purpose);
      assert.ok(favorite_memory.endsWith(summary));
      assert.equal(orderPurpose({ purpose: "いまを残す", favorite_memory }), purpose);
    }
  }
  for (const key of ["toString", "constructor", ["gift"], "unknown", null]) {
    assert.equal(intentFromQuery(key), undefined);
  }
  for (const favorite_memory of [null, "A trip", "制作の目的：invalid\n\n1. Beach"]) {
    assert.equal(orderPurpose({ purpose: "いまを残す", favorite_memory }), "いまを残す");
  }
});

// Exercise the application checkout handler without real credentials or a network.
function load(file, imports = {}) {
  const source = readFileSync(new URL("../app/" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports, console,
    process: { env: {
      NEXT_PUBLIC_SUPABASE_URL: "https://example.invalid", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture",
      SUPABASE_SERVICE_ROLE_KEY: "fixture", STRIPE_SECRET_KEY: "fixture", STRIPE_MODE: "test",
    } },
    require(id) {
      if (!Object.hasOwn(imports, id)) throw Error("Unexpected dependency " + id);
      return imports[id];
    },
  });
  return exports;
}

const orderId = "10000000-0000-4000-8000-000000000001";
async function checkout(patch) {
  const order = {
    id: orderId, user_id: "owner", order_number: "QA", pet_name: "Moka", status: "concept_selected",
    payment_status: "invoice_sent", selected_concept_slot: "A", currency: "JPY",
    plan_id: "video-only", quoted_price: 4980, customer_locale: "ja",
    consented_at: "today", external_ai_consent_at: "today", photo_rights_consented_at: "today",
    terms_version: CONSENT_VERSIONS.terms, privacy_version: CONSENT_VERSIONS.privacy,
    ai_notice_version: CONSENT_VERSIONS.aiNotice, photo_rights_consent_version: CONSENT_VERSIONS.photoRights,
    people_policy_version: CONSENT_VERSIONS.peoplePolicy, ...patch,
  };
  const sessions = [];
  let reservation;
  const stripe = { checkout: { sessions: { create: async (options) => {
    sessions.push(options);
    return { id: "fixture", livemode: false, url: "https://checkout.invalid/" };
  } } } };
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: order.user_id } } }) },
    from(table) {
      return {
        select() { return this; }, eq() { return this; }, in() { return this; },
        order() { return this; }, limit() { return this; }, update() { return this; },
        async maybeSingle() { return { data: table === "orders" ? order : null }; },
        insert(value) { reservation = value; return this; },
        async single() { return { data: { id: "reservation" } }; },
      };
    },
  };
  const { POST } = load("api/payments/checkout/route.ts", {
    "@supabase/supabase-js": { createClient: () => client },
    "next/server": { NextResponse: Response },
    "../../../lib/site": { APPLICATIONS_OPEN: true, DEFAULT_SITE_ORIGIN: "https://example.invalid" },
    "../../../lib/stripe-mode": load("lib/stripe-mode.ts"),
    "../../../lib/stripe-server": { getStripeServerClient: () => stripe },
    "../../../lib/consent": load("lib/consent.ts"),
    "../../../lib/pricing": load("lib/pricing.ts"),
    "../../../lib/i18n/locale": load("lib/i18n/locale.ts"),
    "../../../lib/email/messageNotification": {},
  });
  const result = await POST(new Request("https://example.invalid/api/payments/checkout", {
    method: "POST", headers: { authorization: "Bearer fixture" },
    body: JSON.stringify({ orderId, quoted_price: 1, currency: "usd" }),
  }));
  return { status: result.status, data: await result.json(), sessions, reservation };
}

test("checkout uses the stored yen price, plan and localized studio for both plans", async () => {
  for (const locale of ["ja", "en"]) {
    for (const [plan, price] of [["video-only", 4980], ["memory-film", 12800]]) {
      const result = await checkout({ plan_id: plan, quoted_price: price, customer_locale: locale });
      assert.equal(result.status, 200);
      assert.equal(result.data.url, "https://checkout.invalid/");
      assert.equal(result.sessions.length, 1);
      const [session] = result.sessions;
      assert.equal(session.metadata.plan_id, plan);
      assert.equal(session.locale, locale);
      assert.equal(result.reservation.amount, price);
      assert.equal(session.line_items[0].price_data.unit_amount, price);
      assert.equal(session.line_items[0].price_data.currency, "jpy");
      assert.equal(session.line_items[0].quantity, 1);
      for (const url of [session.cancel_url, session.success_url]) {
        assert.equal(new URL(url).pathname, customerPath(locale, "/studio"));
        assert.equal(new URL(url).searchParams.get("order"), orderId);
      }
    }
  }
});

test("checkout does not create a second payment or bypass concept and consent checks", async () => {
  for (const [change, error] of [
    [{ status: "materials_submitted" }, "order_not_ready"],
    [{ terms_version: "old" }, "consent_required"],
    [{ plan_id: "invalid" }, "invalid_plan"],
    [{ payment_status: "paid" }, null],
  ]) {
    const result = await checkout(change);
    assert.equal(result.sessions.length, 0);
    assert.equal(result.reservation, undefined);
    if (error) assert.equal(result.data.error, error);
    else assert.equal(result.data.paid, true);
  }
});
