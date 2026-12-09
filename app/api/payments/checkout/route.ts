import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { hasCurrentConsent } from "../../../lib/consent";
import { customerLocale, customerPath, customerPlanName } from "../../../lib/i18n/locale";
import { getMemoryPlan, isMemoryPlanId } from "../../../lib/pricing";
import { sendPaymentRequestNotification } from "../../../lib/email/messageNotification";
import { APPLICATIONS_OPEN, DEFAULT_SITE_ORIGIN } from "../../../lib/site";
import { getStripeMode, isStripeLiveMode } from "../../../lib/stripe-mode";
import { getStripeServerClient } from "../../../lib/stripe-server";
import type { MemoryOrder } from "../../../lib/supabase/types";

export const runtime = "nodejs";

type CheckoutRequest = {
  orderId?: unknown;
  locale?: unknown;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  if (!APPLICATIONS_OPEN) {
    return NextResponse.json(
      { error: "applications_paused" },
      { status: 503 },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (
    !supabaseUrl ||
    !publishableKey ||
    !serviceRoleKey ||
    !process.env.STRIPE_SECRET_KEY
  ) {
    return NextResponse.json(
      { error: "server_not_configured" },
      { status: 500 },
    );
  }

  let expectedLivemode: boolean;
  try {
    expectedLivemode = isStripeLiveMode(getStripeMode());
    getStripeServerClient();
  } catch (error) {
    console.error("Stripe mode configuration is invalid", error);
    return NextResponse.json(
      { error: "stripe_mode_not_configured" },
      { status: 500 },
    );
  }

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let payload: CheckoutRequest;
  try {
    payload = (await request.json()) as CheckoutRequest;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const orderId =
    typeof payload.orderId === "string" ? payload.orderId.trim() : "";
  if (!UUID_PATTERN.test(orderId)) {
    return NextResponse.json({ error: "invalid_order" }, { status: 400 });
  }

  const accessToken = authorization.slice(7);
  const userClient = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } },
  });
  const { data: authData, error: authError } =
    await userClient.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Resolve the order with the customer's authenticated client. The orders RLS
  // policy already limits this query to the owner, so a customer who can see
  // the order in Studio can use that same order to begin checkout.
  const { data: orderData, error: orderError } = await userClient
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) {
    console.error("Checkout order lookup failed", {
      code: orderError.code,
      message: orderError.message,
      orderId,
      userId: authData.user.id,
    });
    return NextResponse.json({ error: "order_lookup_failed" }, { status: 500 });
  }
  if (!orderData) {
    return NextResponse.json({ error: "order_not_found" }, { status: 404 });
  }

  let order = orderData as MemoryOrder;
  if (order.plan_id != null && !isMemoryPlanId(order.plan_id)) {
    return NextResponse.json({ error: "invalid_plan" }, { status: 409 });
  }
  const plan = getMemoryPlan(order.plan_id);
  const locale = customerLocale(payload.locale === "ja" || payload.locale === "en" ? payload.locale : order.customer_locale);
  const studioPath = customerPath(locale, "/studio");
  if (order.payment_status === "paid") {
    return NextResponse.json({ paid: true });
  }
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  if (order.payment_status === "pending") {
    if (order.status !== "concept_selected" || !order.selected_concept_slot) {
      return NextResponse.json({ error: "order_not_ready" }, { status: 409 });
    }
    if (!hasCurrentConsent(order)) {
      return NextResponse.json({ error: "consent_required" }, { status: 409 });
    }
    const updatedAt = new Date().toISOString();
    const { error: prepareError } = await admin
      .from("orders")
      .update({ payment_status: "invoice_sent", updated_at: updatedAt })
      .eq("id", order.id)
      .eq("payment_status", "pending");
    if (prepareError) {
      console.error("Automatic payment preparation failed", prepareError);
      return NextResponse.json(
        { error: "payment_preparation_failed" },
        { status: 500 },
      );
    }
    await admin.from("order_events").insert({
      order_id: order.id,
      actor_id: null,
      event_type: "stripe_payment_requested",
      payload: { source: "customer_concept_selection" },
    });
    const refreshed = await admin
      .from("orders")
      .select("*")
      .eq("id", order.id)
      .single();
    if (refreshed.data) order = refreshed.data as MemoryOrder;
    const emailResult = await sendPaymentRequestNotification({
      to: authData.user.email ?? "",
      locale,
      petName: order.pet_name,
      amount: order.quoted_price,
      studioUrl: `${(process.env.SITE_ORIGIN || DEFAULT_SITE_ORIGIN).replace(/\/+$/, "")}${studioPath}?order=${encodeURIComponent(order.id)}#payment`,
      idempotencyKey: `payment-request-${order.id}-${order.updated_at}`,
    });
    if (!emailResult.sent) {
      console.warn("Automatic payment email was not sent", emailResult.reason);
    }
  }
  if (order.payment_status !== "invoice_sent") {
    return NextResponse.json(
      { error: "payment_not_requested" },
      { status: 409 },
    );
  }
  if (order.status !== "concept_selected" || !order.selected_concept_slot) {
    return NextResponse.json({ error: "order_not_ready" }, { status: 409 });
  }
  if (!hasCurrentConsent(order)) {
    return NextResponse.json({ error: "consent_required" }, { status: 409 });
  }
  if (
    !Number.isSafeInteger(order.quoted_price) ||
    order.quoted_price < 100 ||
    order.quoted_price > 1_000_000
  ) {
    return NextResponse.json({ error: "invalid_amount" }, { status: 400 });
  }
  if (order.currency.toUpperCase() !== "JPY") {
    return NextResponse.json(
      { error: "unsupported_currency" },
      { status: 400 },
    );
  }

  const { data: activeSessionData, error: activeSessionError } = await admin
    .from("stripe_checkout_sessions")
    .select("*")
    .eq("order_id", order.id)
    .in("status", ["creating", "open"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (activeSessionError) {
    console.error("Checkout session lookup failed", {
      code: activeSessionError.code,
      message: activeSessionError.message,
      orderId: order.id,
    });
    return NextResponse.json(
      { error: "checkout_storage_unavailable" },
      { status: 500 },
    );
  }


  let activeSession = activeSessionData;
  if (
    activeSession &&
    activeSession.livemode !== null &&
    activeSession.livemode !== expectedLivemode
  ) {
    const { error: retireError } = await admin
      .from("stripe_checkout_sessions")
      .update({ status: "expired", updated_at: new Date().toISOString() })
      .eq("id", activeSession.id);
    if (retireError) {
      console.error("Opposite-mode checkout retirement failed", retireError);
      return NextResponse.json(
        { error: "checkout_storage_unavailable" },
        { status: 500 },
      );
    }
    activeSession = null;
  }

  const stripe = getStripeServerClient();
  if (activeSession?.stripe_session_id) {
    let existing = await stripe.checkout.sessions.retrieve(
      activeSession.stripe_session_id,
    );
    if (existing.status === "open" && existing.url) {
      if (existing.locale === locale) return NextResponse.json({ url: existing.url });
      try {
        existing = await stripe.checkout.sessions.expire(existing.id);
      } catch {
        existing = await stripe.checkout.sessions.retrieve(existing.id);
        if (existing.status === "open") {
          return NextResponse.json({ error: "checkout_is_being_prepared" }, { status: 409 });
        }
      }
    }
    if (existing.status === "complete") {
      return NextResponse.json({ processing: true });
    }
    await admin
      .from("stripe_checkout_sessions")
      .update({ status: "expired", updated_at: new Date().toISOString() })
      .eq("id", activeSession.id);
  } else if (activeSession) {
    const createdAt = new Date(activeSession.created_at).getTime();
    if (Date.now() - createdAt < 5 * 60 * 1000) {
      return NextResponse.json(
        { error: "checkout_is_being_prepared" },
        { status: 409 },
      );
    }
    await admin
      .from("stripe_checkout_sessions")
      .update({ status: "failed", updated_at: new Date().toISOString() })
      .eq("id", activeSession.id);
  }

  const { data: reservation, error: reservationError } = await admin
    .from("stripe_checkout_sessions")
    .insert({
      order_id: order.id,
      user_id: order.user_id,
      amount: order.quoted_price,
      currency: order.currency.toLowerCase(),
      status: "creating",
      livemode: expectedLivemode,
    })
    .select("*")
    .single();

  if (reservationError || !reservation) {
    const { data: concurrentSession, error: concurrentSessionError } =
      await admin
        .from("stripe_checkout_sessions")
        .select("stripe_session_id,status")
        .eq("order_id", order.id)
        .in("status", ["creating", "open"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
    if (concurrentSessionError) {
      console.error("Concurrent checkout lookup failed", {
        code: concurrentSessionError.code,
        message: concurrentSessionError.message,
        orderId: order.id,
      });
      return NextResponse.json(
        { error: "checkout_storage_unavailable" },
        { status: 500 },
      );
    }
    if (concurrentSession?.stripe_session_id) {
      const existing = await stripe.checkout.sessions.retrieve(
        concurrentSession.stripe_session_id,
      );
      if (existing.status === "open" && existing.url && existing.locale === locale)
        return NextResponse.json({ url: existing.url });
      if (existing.status === "complete") return NextResponse.json({ processing: true });
    }
    if (concurrentSession) {
      return NextResponse.json(
        { error: "checkout_is_being_prepared" },
        { status: 409 },
      );
    }
    console.error("Checkout session reservation failed", {
      code: reservationError?.code,
      message: reservationError?.message,
      orderId: order.id,
    });
    return NextResponse.json(
      { error: "checkout_storage_unavailable" },
      { status: 500 },
    );
  }

  const origin = (process.env.SITE_ORIGIN || DEFAULT_SITE_ORIGIN).replace(
    /\/+$/,
    "",
  );
  const metadata = {
    order_id: order.id,
    order_number: order.order_number,
    user_id: order.user_id,
    checkout_record_id: reservation.id,
    plan_id: plan.planId,
  };

  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        locale,
        adaptive_pricing: { enabled: false },
        payment_method_types: ["card"],
        customer_email: authData.user.email ?? undefined,
        client_reference_id: order.id,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "jpy",
              unit_amount: order.quoted_price,
              product_data: {
                name: `WAN MEMORY ${customerPlanName(plan, locale)}`,
                description: locale === "en"
                  ? `Moving storybook for ${order.pet_name} (${order.order_number}, tax included)`
                  : `${order.pet_name}ちゃんの動く絵本制作（${order.order_number}・税込）`,
              },
            },
          },
        ],
        metadata,
        payment_intent_data: {
          description: `WAN MEMORY ${order.order_number}`,
          metadata,
          receipt_email: authData.user.email ?? undefined,
        },
        success_url: `${origin}${studioPath}?order=${encodeURIComponent(order.id)}&payment=success&session_id={CHECKOUT_SESSION_ID}#payment`,
        cancel_url: `${origin}${studioPath}?order=${encodeURIComponent(order.id)}&payment=cancelled#payment`,
        expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
        submit_type: "pay",
      },
      {
        idempotencyKey: `wm-checkout-${reservation.id}`,
      },
    );

    if (!session.url) throw new Error("checkout_url_missing");
    if (session.livemode !== expectedLivemode) {
      throw new Error("stripe_session_mode_mismatch");
    }
    const { error: saveError } = await admin
      .from("stripe_checkout_sessions")
      .update({
        stripe_session_id: session.id,
        status: "open",
        livemode: session.livemode,
        expires_at: session.expires_at
          ? new Date(session.expires_at * 1000).toISOString()
          : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reservation.id);
    if (saveError) throw saveError;

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe Checkout creation failed", error);
    await admin
      .from("stripe_checkout_sessions")
      .update({ status: "failed", updated_at: new Date().toISOString() })
      .eq("id", reservation.id);
    return NextResponse.json({ error: "checkout_failed" }, { status: 502 });
  }
}
