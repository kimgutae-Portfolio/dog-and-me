"use client";

/* eslint-disable @next/next/no-img-element */

import { orderPurpose } from "../lib/order-intent";
import { BrandLogo } from "../components/BrandLogo";
import { customerPlanName, type CustomerLocale } from "../lib/i18n/locale";
import { CustomerLanguageLink } from "../components/CustomerLanguageLink";
import { useCustomerLanguage } from "../lib/i18n/CustomerLanguage";
import { studioEnglish } from "../lib/i18n/studio";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChangeEvent,
  FormEvent,
  MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "../components/AuthProvider";
import { CONSENT_VERSIONS, hasCurrentConsent } from "../lib/consent";
import { APPLICATIONS_OPEN } from "../lib/site";
import { notifyAdminFromCustomer } from "../lib/adminPushClient";
import { trackCommerceEvent, trackEvent, trackOnce } from "../lib/analytics";
import { storybookCommerce } from "../lib/analytics-config";
import { HOME_STUDIO_LOCATIONS } from "../lib/home-studio";
import { getMemoryPlan } from "../lib/pricing";
import { getSupabaseBrowserClient } from "../lib/supabase/client";
import type {
  Delivery,
  FilmConcept,
  LineStickerDelivery,
  MemoryOrder,
  OrderAsset,
  OrderMemory,
  OrderMessage,
  RevisionRequest,
} from "../lib/supabase/types";
import { ORDER_STATUS_LABELS } from "../lib/supabase/types";
import { uploadMessageAttachment, uploadOrderImages } from "../lib/supabase/uploads";
import { ChatWidget } from "./ChatWidget";
import { AccountDeletion } from "./AccountDeletion";
import { MemoryShareManager } from "./MemoryShareManager";
import { LineStickerPanel } from "./LineStickerPanel";
import { StudioWelcome } from "./StudioWelcome";
import {
  hasSeenPhotoUploadGuide,
  PhotoUploadGuideDialog,
  rememberPhotoUploadGuide,
} from "../components/PhotoUploadGuideDialog";

const journeySteps = [
  ["受付", "写真とお話をお預かり"],
  ["素材確認", "担当者が内容を確認"],
  ["物語案の提案", "つながり方の異なる2案をご提案"],
  ["1案選択", "お客様が方向性を決定"],
  ["絵本確認", "全ページと文章をご確認"],
  ["動画制作", "5つの物語を各5秒で制作"],
  ["確認・修正", "約40秒の映像を最終確認"],
  ["お届け", "動く絵本と期限なしの専用サイトを納品"],
] as const;

const statusStep: Record<MemoryOrder["status"], number> = {
  awaiting_materials: 0,
  materials_submitted: 0,
  reviewing_materials: 1,
  concepts_ready: 2,
  concept_selected: 3,
  stills_review: 4,
  production: 5,
  customer_review: 6,
  revision_requested: 6,
  quality_check: 6,
  delivered: 7,
  cancelled: 0,
};

function formatDate(value: string | null, locale: CustomerLocale) {
  return value
    ? new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ja-JP", { dateStyle: "medium" }).format(
        new Date(value),
      )
    : "確認後にご案内";
}

function formatDateTime(value: string | null, locale: CustomerLocale) {
  return value
    ? new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ja-JP", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";
}

export function StudioClient() {
  const { t, locale, path } = useCustomerLanguage(studioEnglish);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const [orders, setOrders] = useState<MemoryOrder[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [assets, setAssets] = useState<OrderAsset[]>([]);
  const [memories, setMemories] = useState<OrderMemory[]>([]);
  const [concepts, setConcepts] = useState<FilmConcept[]>([]);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [lineStickerDelivery, setLineStickerDelivery] =
    useState<LineStickerDelivery | null>(null);
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [revisions, setRevisions] = useState<RevisionRequest[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoDownloadUrl, setVideoDownloadUrl] = useState("");
  const [reviewVideoUrl, setReviewVideoUrl] = useState("");
  const [lineStickerPreviewUrl, setLineStickerPreviewUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deliveredTab, setDeliveredTab] = useState<
    "delivery" | "film" | "stills" | "materials"
  >("delivery");
  const [pendingConceptSlot, setPendingConceptSlot] = useState<
    "A" | "B" | null
  >(null);
  const [confirmingConcept, setConfirmingConcept] = useState(false);
  const [conceptReceipt, setConceptReceipt] = useState<{
    slot: "A" | "B";
    title: string;
    checkoutUrl: string | null;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [pendingPhotoInputId, setPendingPhotoInputId] = useState("");
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);
  const [savingMemoryId, setSavingMemoryId] = useState<string | null>(null);
  const [sourcePhotoUrls, setSourcePhotoUrls] = useState<
    Record<string, string>
  >({});
  const [sendingMessage, setSendingMessage] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [revisionCategory, setRevisionCategory] = useState("絵の動き");
  const [revisionBody, setRevisionBody] = useState("");
  const [revisionMemoryIds, setRevisionMemoryIds] = useState<string[]>([]);
  const [approvalChecked, setApprovalChecked] = useState(false);
  const [approvingReview, setApprovingReview] = useState(false);
  const [sceneStillUrls, setSceneStillUrls] = useState<Record<string, string>>(
    {},
  );
  const [stillsApprovalChecked, setStillsApprovalChecked] = useState(false);
  const [approvingStills, setApprovingStills] = useState(false);
  const [stillsChangeBody, setStillsChangeBody] = useState("");
  const [stillsChangeMemoryIds, setStillsChangeMemoryIds] = useState<string[]>(
    [],
  );
  const [sendingStillsChange, setSendingStillsChange] = useState(false);
  const [acceptingConsent, setAcceptingConsent] = useState(false);
  const [consentTermsChecked, setConsentTermsChecked] = useState(false);
  const [consentPhotoRightsChecked, setConsentPhotoRightsChecked] =
    useState(false);
  const [consentAiChecked, setConsentAiChecked] = useState(false);
  const [startingPayment, setStartingPayment] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const requestedOrderId = searchParams.get("order") ?? "";
  const received = searchParams.get("received") === "1";
  const paymentResult = searchParams.get("payment");
  const fromHome = searchParams.get("from") === "home" &&
    !searchParams.has("order") && !searchParams.has("payment") && !searchParams.has("received");
  const entryLocation = HOME_STUDIO_LOCATIONS.find((location) => location === searchParams.get("entry"));
  const giftEntry = fromHome && entryLocation === "gift";

  useEffect(() => {
    if (authLoading) return;
    if (fromHome) {
      trackOnce("home-studio-view", () => trackEvent("home_studio_view", {
        cta_location: entryLocation ?? "unknown",
        signed_in: Boolean(user),
      }));
    } else if (!user) {
      router.replace(path(`/auth?${new URLSearchParams({ next: path("/studio") })}`));
    }
  }, [authLoading, entryLocation, fromHome, path, router, user]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeProfileMenu = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") setProfileMenuOpen(false);
        return;
      }
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", closeProfileMenu);
    window.addEventListener("keydown", closeProfileMenu);
    return () => {
      window.removeEventListener("pointerdown", closeProfileMenu);
      window.removeEventListener("keydown", closeProfileMenu);
    };
  }, [profileMenuOpen]);

  const loadOrders = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
    if (!user) return;
    if (!silent) setLoading(true);
    const supabase = getSupabaseBrowserClient();
    const { data, error: ordersError } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (ordersError) {
      setError(t("制作室の情報を読み込めませんでした。"));
      if (!silent) setLoading(false);
      return;
    }
    const loadedOrders = (data ?? []) as MemoryOrder[];
    setOrders(loadedOrders);
    const nextId = loadedOrders.some((order) => order.id === requestedOrderId)
      ? requestedOrderId
      : (loadedOrders[0]?.id ?? "");
    setSelectedOrderId((current) =>
      current && loadedOrders.some((order) => order.id === current)
        ? current
        : nextId,
    );
    if (!silent) setLoading(false);
    },
    [requestedOrderId, user],
  );

  const loadDetails = useCallback(async (orderId: string) => {
    if (!orderId) return;
    const supabase = getSupabaseBrowserClient();
    const [
      assetResult,
      memoryResult,
      conceptResult,
      deliveryResult,
      lineStickerResult,
      messageResult,
      revisionResult,
    ] = await Promise.all([
      supabase
        .from("assets")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at"),
      supabase
        .from("order_memories")
        .select("*")
        .eq("order_id", orderId)
        .order("sort_order"),
      supabase
        .from("concepts")
        .select("*")
        .eq("order_id", orderId)
        .eq("status", "published")
        .order("slot"),
      supabase
        .from("deliveries")
        .select("*")
        .eq("order_id", orderId)
        .maybeSingle(),
      supabase
        .from("line_sticker_deliveries")
        .select("*")
        .eq("order_id", orderId)
        .maybeSingle(),
      supabase
        .from("messages")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at"),
      supabase
        .from("revision_requests")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false }),
    ]);
    setAssets((assetResult.data ?? []) as OrderAsset[]);
    setMemories((memoryResult.data ?? []) as OrderMemory[]);
    setConcepts((conceptResult.data ?? []) as FilmConcept[]);
    setDelivery((deliveryResult.data as Delivery | null) ?? null);
    setLineStickerDelivery(
      (lineStickerResult.data as LineStickerDelivery | null) ?? null,
    );
    const fetchedMessages = (messageResult.data ?? []) as OrderMessage[];
    setMessages((current) => {
      // A refresh may have started before a just-sent message was inserted.
      // Merge instead of replacing so that a late response cannot erase the
      // customer's optimistic/confirmed message from the open conversation.
      const merged = new Map(
        current
          .filter((message) => message.order_id === orderId)
          .map((message) => [message.id, message]),
      );
      fetchedMessages.forEach((message) => merged.set(message.id, message));
      return [...merged.values()].sort((a, b) =>
        a.created_at.localeCompare(b.created_at),
      );
    });
    setRevisions((revisionResult.data ?? []) as RevisionRequest[]);
    setVideoUrl("");
    setVideoDownloadUrl("");
    setReviewVideoUrl("");
    setLineStickerPreviewUrl("");
  }, []);

  useEffect(() => {
    const timer = user && !giftEntry ? window.setTimeout(() => loadOrders(), 0) : undefined;
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [giftEntry, loadOrders, user]);
  useEffect(() => {
    const timer = selectedOrderId
      ? window.setTimeout(() => loadDetails(selectedOrderId), 0)
      : undefined;
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [loadDetails, selectedOrderId]);

  const order = useMemo(
    () => orders.find((item) => item.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );
  const plan = getMemoryPlan(order?.plan_id);

  useEffect(() => {
    if (paymentResult !== "success" || !user) return;
    if (order?.payment_status === "paid") {
      const url = new URL(window.location.href);
      url.searchParams.delete("payment");
      url.searchParams.delete("session_id");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      return;
    }
    let attempts = 0;
    const firstRefresh = window.setTimeout(() => {
      void loadOrders({ silent: true });
    }, 0);
    const interval = window.setInterval(() => {
      attempts += 1;
      void loadOrders({ silent: true });
      if (attempts >= 10) window.clearInterval(interval);
    }, 2000);
    return () => {
      window.clearTimeout(firstRefresh);
      window.clearInterval(interval);
    };
  }, [loadOrders, order?.payment_status, paymentResult, user]);
  const finalAsset = useMemo(
    () =>
      delivery
        ? (assets.find((asset) => asset.id === delivery.final_asset_id) ?? null)
        : null,
    [assets, delivery],
  );
  const reviewAsset = useMemo(
    () =>
      assets.filter((asset) => asset.category === "review_video").at(-1) ??
      null,
    [assets],
  );
  const sceneStills = useMemo(
    () =>
      assets
        .filter((asset) => asset.category === "scene_still")
        .sort(
          (a, b) =>
            a.scene_sort_order - b.scene_sort_order ||
            a.created_at.localeCompare(b.created_at),
        ),
    [assets],
  );
  const lineStickerPreviewAsset = useMemo(
    () =>
      lineStickerDelivery?.preview_asset_id
        ? (assets.find(
            (asset) => asset.id === lineStickerDelivery.preview_asset_id,
          ) ?? null)
        : null,
    [assets, lineStickerDelivery],
  );

  useEffect(() => {
    if (!finalAsset) return;
    const supabase = getSupabaseBrowserClient();
    const downloadName = `wan-memory-${order?.order_number ?? "storybook"}.mp4`;
    Promise.all([
      supabase.storage
        .from("order-assets")
        .createSignedUrl(finalAsset.storage_path, 3600),
      supabase.storage
        .from("order-assets")
        .createSignedUrl(finalAsset.storage_path, 3600, {
          download: downloadName,
        }),
    ]).then(([playback, download]) => {
      setVideoUrl(playback.data?.signedUrl ?? "");
      setVideoDownloadUrl(download.data?.signedUrl ?? "");
    });
  }, [finalAsset, order?.order_number]);

  useEffect(() => {
    if (!reviewAsset) return;
    getSupabaseBrowserClient()
      .storage.from("order-assets")
      .createSignedUrl(reviewAsset.storage_path, 3600)
      .then(({ data }) => setReviewVideoUrl(data?.signedUrl ?? ""));
  }, [reviewAsset]);

  useEffect(() => {
    if (!lineStickerPreviewAsset) return;
    getSupabaseBrowserClient()
      .storage.from("order-assets")
      .createSignedUrl(lineStickerPreviewAsset.storage_path, 3600)
      .then(({ data }) => setLineStickerPreviewUrl(data?.signedUrl ?? ""));
  }, [lineStickerPreviewAsset]);

  useEffect(() => {
    let cancelled = false;
    const supabase = getSupabaseBrowserClient();
    Promise.all(
      sceneStills.map(async (asset) => {
        const { data } = await supabase.storage
          .from("order-assets")
          .createSignedUrl(asset.storage_path, 3600);
        return [asset.id, data?.signedUrl ?? ""] as const;
      }),
    ).then((entries) => {
      if (!cancelled) setSceneStillUrls(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [sceneStills]);

  const currentStep = order ? statusStep[order.status] : 0;
  const isOrderOwner = Boolean(order && user && order.user_id === user.id);
  const readOnlyPreview = Boolean(
    order &&
      profile?.role === "admin" &&
      (searchParams.get("preview") === "1" || !isOrderOwner),
  );
  const canOperateOrder = isOrderOwner && !readOnlyPreview;
  useEffect(() => {
    if (paymentResult !== "cancelled" || !order || !canOperateOrder || profile?.role === "admin") return;
    trackOnce(`checkout-cancel:${order.id}`, () => trackEvent("checkout_cancel", { payment_provider: "stripe" }));
  }, [canOperateOrder, order, paymentResult, profile?.role]);
  const canManageDeliveredWebsite = Boolean(
    order &&
      plan.includesWebsite &&
      profile?.role === "admin" &&
      order.status === "delivered" &&
      searchParams.get("manage") === "website",
  );
  const consentCurrent = order ? hasCurrentConsent(order) : false;
  const effectiveConceptSlot =
    pendingConceptSlot ?? order?.selected_concept_slot ?? null;
  const pendingConcept = effectiveConceptSlot
    ? (concepts.find((concept) => concept.slot === effectiveConceptSlot) ??
      null)
    : null;
  const canEditConcept =
    canOperateOrder &&
    (order?.status === "concepts_ready" ||
      order?.status === "concept_selected");
  useEffect(() => {
    if (!order || !canOperateOrder || profile?.role === "admin" || concepts.length === 0) return;
    const section = document.getElementById("concepts");
    if (!section) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      trackOnce(`proposal-view:${order.id}`, () => trackEvent("proposal_view", { proposal_count: concepts.length }));
      observer.disconnect();
    }, { threshold: 0.1 });
    observer.observe(section);
    return () => observer.disconnect();
  }, [canOperateOrder, concepts.length, order, profile?.role]);

  useEffect(() => {
    if (!order || !user || !canOperateOrder || profile?.role === "admin" || order.payment_status !== "paid" || order.quoted_price <= 0) return;
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await getSupabaseBrowserClient().auth.getSession();
        const token = data.session?.access_token;
        if (!token) return;
        const response = await fetch("/api/payments/analytics", {
          method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: order.id }),
        });
        const result = await response.json() as { purchase?: { transaction_id?: unknown; value?: unknown; currency?: unknown } };
        const purchase = result.purchase;
        if (cancelled || !response.ok || !purchase || typeof purchase.transaction_id !== "string" || !/^wm_[0-9a-f]{32}$/.test(purchase.transaction_id) || typeof purchase.value !== "number" || !Number.isSafeInteger(purchase.value) || purchase.value <= 0 || purchase.currency !== "JPY") return;
        const { value, transaction_id } = purchase;
        trackOnce(`purchase:${purchase.transaction_id}`, () => trackCommerceEvent("purchase", {
          ...storybookCommerce(value), transaction_id,
        }), true);
      } catch { /* Payment and customer access never depend on marketing analytics. */ }
    })();
    return () => { cancelled = true; };
  }, [canOperateOrder, order, profile?.role, user]);
  const sourceAssets = assets.filter(
    (asset) => asset.category === "source_image",
  );
  const canManageSourcePhotos = Boolean(
    canOperateOrder &&
      order &&
      (order.source_photo_change_open ||
        (["materials_submitted", "reviewing_materials"].includes(order.status) &&
          order.photo_analysis_status !== "approved")),
  );
  const canAddPhotos = canManageSourcePhotos;

  const interceptFirstPhotoUpload = (
    event: MouseEvent<HTMLLabelElement>,
    inputId: string,
  ) => {
    if (hasSeenPhotoUploadGuide()) return;
    event.preventDefault();
    setPendingPhotoInputId(inputId);
  };

  const continueToFirstPhoto = () => {
    const inputId = pendingPhotoInputId;
    rememberPhotoUploadGuide();
    setPendingPhotoInputId("");
    window.setTimeout(() => document.getElementById(inputId)?.click(), 0);
  };
  useEffect(() => {
    let cancelled = false;
    const photos = assets.filter((asset) => asset.category === "source_image");
    void Promise.all(
      photos.map(async (asset) => {
        const { data } = await getSupabaseBrowserClient()
          .storage.from("order-assets")
          .createSignedUrl(asset.storage_path, 3600);
        return [asset.id, data?.signedUrl ?? ""] as const;
      }),
    ).then((entries) => {
      if (!cancelled) setSourcePhotoUrls(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [assets]);
  const revisionsRemaining = order
    ? Math.max(order.revision_limit - order.revision_used, 0)
    : 0;
  const stillsChangesRemaining = order
    ? Math.max(order.stills_revision_limit - order.stills_revision_used, 0)
    : 0;
  const hasOpenStillsChange = Boolean(order?.stills_change_open);
  const waitingForConcepts = Boolean(
    order && ["materials_submitted", "reviewing_materials"].includes(order.status),
  );
  const hasOpenRevisions = revisions.some(
    (revision) => revision.status === "open",
  );
  const hasPendingConceptChange = Boolean(
    canEditConcept &&
      pendingConcept &&
      effectiveConceptSlot !== order?.selected_concept_slot,
  );
  const nextAction = useMemo(() => {
    if (!order) return null;
    if (
      !consentCurrent &&
      !["delivered", "cancelled"].includes(order.status)
    ) {
      return {
        title: "現在の同意内容を確認",
        copy: "制作を続けるため、3つの確認項目にチェックして注文へ記録してください。",
        href: "#consent-renewal",
        label: "同意内容を確認する",
      };
    }
    if (order.payment_status === "invoice_sent") {
      return {
        title: "制作料金のお支払い",
        copy: "内容・料金・キャンセル条件をご確認のうえ、カード決済へお進みください。",
        href: "#payment",
        label: "お支払い内容を確認する",
      };
    }
    if (
      ["materials_submitted", "reviewing_materials"].includes(order.status) &&
      order.photo_analysis_status === "approved"
    ) {
      return {
        title: "物語案を準備しています",
        copy: "写真とお預かり内容の確認は完了しました。次に、2つの物語案を担当者が準備します。",
        href: "#messages",
        label: "担当者へ連絡する",
      };
    }
    switch (order.status) {
      case "awaiting_materials":
        return {
          title: "写真とお預かり内容を確認",
          copy: "追加したい写真があれば、ここからいつでも送れます。",
          href: "#materials",
          label: "写真を確認・追加する",
        };
      case "materials_submitted":
      case "reviewing_materials":
        return {
          title: "担当者が写真とお話を確認中",
          copy: "送信は完了しています。担当者が内容を確認し、物語案をご用意すると、次の「物語案を選ぶ」ステップが開きます。今はそのままお待ちください。",
          href: "#messages",
          label: "質問・変更を相談する",
        };
      case "concepts_ready":
        return {
          title: "2つの物語案から1案を選択",
          copy: "気になる案を選び、制作希望を送信してください。",
          href: "#concepts",
          label: "物語案を選ぶ",
        };
      case "concept_selected":
        return {
          title: "選んだ物語を確認",
          copy: "絵本ページの制作へ進む前なら、もう一方の案へ変更できます。",
          href: "#concepts",
          label: "選択した案を見る",
        };
      case "stills_review":
        return {
          title: "絵本ページと文章を確認",
          copy: "動画にする前の絵本ページと、その場面に入る物語文が届いています。",
          href: "#stills",
          label: "絵本ページを見る",
        };
      case "production":
        return {
          title: "動く絵本を制作しています",
          copy: "承認された5枚の絵を各5秒で動かし、約40秒の作品へ文章とBGMを重ねています。",
          href: "#messages",
          label: "担当者へ連絡する",
        };
      case "customer_review":
      case "revision_requested":
      case "quality_check":
        return reviewAsset
          ? order.status === "quality_check"
            ? {
                title: "映像の確定を受け付けました",
                copy: "担当者が承認記録を確認し、最終納品の準備を進めています。",
                href: "#review-video",
                label: "確定した映像を見る",
              }
            : {
                title:
                  order.status === "revision_requested"
                    ? t("修正内容を反映しています")
                    : t("完成前の映像を確認"),
                copy:
                  order.status === "revision_requested"
                    ? t("修正版の公開まで、現在の映像を確認できます。")
                    : t("映像を見て、修正を依頼するか、この映像で確定してください。"),
                href: "#review-video",
                label: "確認映像を見る",
              }
          : {
              title: "仕上がりを確認中",
              copy: "最終確認が終わり次第、この制作室でお知らせします。",
              href: "#messages",
              label: "担当者へ連絡する",
            };
      case "delivered":
        return null;
      case "cancelled":
        return {
          title: "このご相談は停止中です",
          copy: "再開や確認をご希望の場合は、担当者へメッセージをお送りください。",
          href: "#messages",
          label: "担当者へ連絡する",
        };
    }
  }, [consentCurrent, order, reviewAsset]);

  useEffect(() => {
    if (!conceptReceipt) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConceptReceipt(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [conceptReceipt]);

  const confirmConcept = async () => {
    if (
      !order ||
      !canOperateOrder ||
      !pendingConceptSlot ||
      !pendingConcept ||
      !canEditConcept
    )
      return;
    const slot = pendingConceptSlot;
    const conceptTitle = pendingConcept.title;
    setError("");
    setNotice("");
    setConfirmingConcept(true);
    const { error: selectError } = await getSupabaseBrowserClient().rpc(
      "select_memory_concept",
      { p_order_id: order.id, p_slot: slot },
    );
    if (selectError) {
      setError(t("物語案を送信できませんでした。もう一度お試しください。"));
      setConfirmingConcept(false);
      return;
    }
    if (profile?.role !== "admin") trackEvent("proposal_select", { proposal_slot: slot });
    setOrders((current) =>
      current.map((item) =>
        item.id === order.id
          ? {
              ...item,
              selected_concept_slot: slot,
              status: "concept_selected",
              stage_updated_at: new Date().toISOString(),
            }
          : item,
      ),
    );
    // A complimentary order is already marked paid, so there is no checkout to
    // prepare — confirm the selection without a payment step. Checking the
    // status up front also keeps a genuine checkout failure (which returns null
    // and sets its own error) from being mistaken for a free order.
    const alreadyPaid = order.payment_status === "paid";
    const checkoutUrl = alreadyPaid
      ? null
      : await startStripeCheckout(true, false);
    if (alreadyPaid || checkoutUrl) {
      setNotice("");
      setConceptReceipt({ slot, title: conceptTitle, checkoutUrl });
    }
    setConfirmingConcept(false);
  };

  const addPhotos = async (
    event: ChangeEvent<HTMLInputElement>,
    memory: OrderMemory,
  ) => {
    if (!user || !order || !canAddPhotos) return;
    const existingPhotos = sourceAssets
      .filter((asset) => asset.memory_id === memory.id)
      .sort(
        (a, b) =>
          (a.memory_photo_sort_order ?? 99) -
          (b.memory_photo_sort_order ?? 99),
      );
    const files = Array.from(event.target.files ?? []).slice(
      0,
      Math.max(0, 3 - existingPhotos.length),
    );
    if (!files.length) return;
    setUploading(true);
    setUploadProgress(0);
    setError("");
    try {
      const uploaded = await uploadOrderImages(
        getSupabaseBrowserClient(),
        user.id,
        order.id,
        files,
        (completed, total) =>
          setUploadProgress(Math.round((completed / total) * 100)),
        memory.id,
      );
      const { error: linkError } = await getSupabaseBrowserClient().rpc(
        "assign_memory_photos",
        {
          p_order_id: order.id,
          p_memory_id: memory.id,
          p_asset_ids: [
            ...existingPhotos.map((asset) => asset.id),
            ...uploaded.map((asset) => asset.id),
          ],
        },
      );
      if (linkError) throw linkError;
      setNotice(t("「{}」に写真を{}枚追加しました。", memory.title, files.length));
      await Promise.all([loadDetails(order.id), loadOrders()]);
    } catch (caught) {
      console.error(caught);
      setError(t("写真を追加できませんでした。形式と通信状態をご確認ください。"));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const deleteStoryPhoto = async (memory: OrderMemory, asset: OrderAsset) => {
    if (!order || !canManageSourcePhotos || uploading || deletingPhotoId) return;
    const memoryPhotos = sourceAssets
      .filter((candidate) => candidate.memory_id === memory.id)
      .sort(
        (a, b) =>
          (a.memory_photo_sort_order ?? 99) -
          (b.memory_photo_sort_order ?? 99),
      );
    if (memoryPhotos.length <= 1) {
      setError(t("各物語には写真が1枚必要です。別の写真を追加してから削除してください。"));
      return;
    }
    if (!window.confirm(t("「{}」からこの写真を削除しますか？", memory.title)))
      return;

    const remainingIds = memoryPhotos
      .filter((candidate) => candidate.id !== asset.id)
      .map((candidate) => candidate.id);
    setDeletingPhotoId(asset.id);
    setError("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: unlinkError } = await supabase.rpc(
        "assign_memory_photos",
        {
          p_order_id: order.id,
          p_memory_id: memory.id,
          p_asset_ids: remainingIds,
        },
      );
      if (unlinkError) throw unlinkError;
      const { error: storageError } = await supabase.storage
        .from("order-assets")
        .remove([asset.storage_path]);
      if (storageError) throw storageError;
      const { error: assetError } = await supabase
        .from("assets")
        .delete()
        .eq("id", asset.id);
      if (assetError) throw assetError;
      setNotice(t("「{}」の写真を削除しました。", memory.title));
      await Promise.all([loadDetails(order.id), loadOrders()]);
    } catch (caught) {
      console.error(caught);
      setError(t("写真を削除できませんでした。もう一度お試しください。"));
    } finally {
      setDeletingPhotoId(null);
    }
  };

  const saveMemoryCopy = async (
    event: FormEvent<HTMLFormElement>,
    memory: OrderMemory,
  ) => {
    event.preventDefault();
    if (!order || !canManageSourcePhotos || savingMemoryId) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const whenText = String(form.get("when_text") ?? "").trim();
    const location = String(form.get("location") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    if (!title || !description) {
      setError(t("思い出のタイトルと内容を入力してください。"));
      return;
    }
    setSavingMemoryId(memory.id);
    setError("");
    try {
      const { error: saveError } = await getSupabaseBrowserClient().rpc(
        "update_order_memory_entry",
        {
          p_order_id: order.id,
          p_memory_id: memory.id,
          p_title: title,
          p_when_text: whenText,
          p_location: location,
          p_description: description,
        },
      );
      if (saveError) throw saveError;
      const updatedMemory: OrderMemory = {
        ...memory,
        title,
        when_text: whenText || null,
        location: location || null,
        description,
        updated_at: new Date().toISOString(),
      };
      const applySavedMemory = () =>
        setMemories((current) =>
          current.map((item) =>
            item.id === memory.id ? updatedMemory : item,
          ),
        );
      applySavedMemory();
      setNotice(t("「{}」の文章を保存しました。担当者が変更内容を確認します。", title));
      await Promise.all([loadDetails(order.id), loadOrders()]);
      // Keep the confirmed values visible even if a just-started detail fetch
      // briefly returns its pre-update snapshot.
      applySavedMemory();
    } catch (caught) {
      console.error(caught);
      setError(t("物語の文章を保存できませんでした。もう一度お試しください。"));
    } finally {
      setSavingMemoryId(null);
    }
  };

  const sendMessage = async (
    body: string,
    attachmentFile?: File,
  ): Promise<boolean> => {
    if (
      !user ||
      !order ||
      order.user_id !== user.id ||
      (!body.trim() && !attachmentFile) ||
      sendingMessage
    )
      return false;
    const trimmedBody = body.trim();
    const optimisticId = `pending-${crypto.randomUUID()}`;
    const optimisticAttachmentUrl = attachmentFile
      ? URL.createObjectURL(attachmentFile)
      : null;
    const optimisticMessage: OrderMessage = {
      id: optimisticId,
      order_id: order.id,
      sender_id: user.id,
      body: trimmedBody,
      status: "open",
      resolved_at: null,
      resolved_by: null,
      read_at: null,
      // The real path lives in Storage and needs a signed URL; the optimistic
      // row shows the local blob URL instead so the preview appears instantly.
      attachment_path: optimisticAttachmentUrl,
      attachment_mime_type: attachmentFile?.type ?? null,
      attachment_size: attachmentFile?.size ?? null,
      created_at: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimisticMessage]);
    setSendingMessage(true);
    setError("");
    try {
      const supabase = getSupabaseBrowserClient();
      let attachment: { path: string; mimeType: string; size: number } | null = null;
      if (attachmentFile) {
        try {
          attachment = await uploadMessageAttachment(
            supabase,
            user.id,
            order.id,
            attachmentFile,
          );
        } catch (uploadFailure) {
          console.error(uploadFailure);
          setMessages((current) =>
            current.filter((message) => message.id !== optimisticId),
          );
          setError(
            uploadFailure instanceof Error
              ? uploadFailure.message
              : t("写真を送信できませんでした。"),
          );
          return false;
        }
      }
      const { data: insertedMessage, error: messageError } = await supabase
        .from("messages")
        .insert({
          order_id: order.id,
          sender_id: user.id,
          body: trimmedBody,
          attachment_path: attachment?.path ?? null,
          attachment_mime_type: attachment?.mimeType ?? null,
          attachment_size: attachment?.size ?? null,
        })
        .select("*")
        .single();
      if (messageError) {
        setMessages((current) =>
          current.filter((message) => message.id !== optimisticId),
        );
        setError(t("メッセージを送信できませんでした。"));
        return false;
      }
      if (insertedMessage) {
        setMessages((current) => {
          const withoutOptimistic = current.filter(
            (message) => message.id !== optimisticId,
          );
          return withoutOptimistic.some(
            (message) => message.id === insertedMessage.id,
          )
            ? withoutOptimistic
            : [...withoutOptimistic, insertedMessage as OrderMessage].sort(
                (a, b) => a.created_at.localeCompare(b.created_at),
              );
        });
      }
      setNotice(t("担当者へメッセージを送りました。"));
      // Notification and refresh are deliberately best-effort: neither can
      // make a successfully inserted message look like a failed send.
      void notifyAdminFromCustomer(order.id, "customer_message", `${Date.now()}`);
      void loadDetails(order.id);
      return true;
    } catch (caught) {
      console.error(caught);
      setMessages((current) =>
        current.filter((message) => message.id !== optimisticId),
      );
      setError(t("メッセージを送信できませんでした。通信状態をご確認ください。"));
      return false;
    } finally {
      if (optimisticAttachmentUrl) URL.revokeObjectURL(optimisticAttachmentUrl);
      setSendingMessage(false);
    }
  };

  const requestRevision = async (event: FormEvent) => {
    event.preventDefault();
    if (
      !order ||
      !canOperateOrder ||
      !revisionBody.trim() ||
      revisionMemoryIds.length === 0 ||
      revisionMemoryIds.length > revisionsRemaining
    )
      return;
    const { error: revisionError } = await getSupabaseBrowserClient().rpc(
      "request_order_revision",
      {
        p_order_id: order.id,
        p_category: revisionCategory,
        p_body: revisionBody.trim(),
        p_memory_ids: revisionMemoryIds,
      },
    );
    if (revisionError) {
      setError(
        revisionError.message.includes("revision scene limit reached")
          ? t("選択した場面数が、残りの映像修正枠を超えています。")
          : revisionError.message.includes("previous revision is still open")
            ? t("前回の修正対応が完了するまでお待ちください。")
            : revisionError.message.includes("revision scenes required")
              ? t("修正する場面を選んでください。")
            : t("修正依頼を送信できませんでした。"),
      );
      return;
    }
    const requestedSceneCount = revisionMemoryIds.length;
    setRevisionBody("");
    setRevisionMemoryIds([]);
    setNotice(t("映像{}場面の修正依頼を受け付けました。", requestedSceneCount));
    await notifyAdminFromCustomer(order.id, "customer_revision", `${Date.now()}`);
    await Promise.all([loadOrders(), loadDetails(order.id)]);
  };

  const acceptCurrentConsents = async () => {
    if (
      !order ||
      !canOperateOrder ||
      !consentTermsChecked ||
      !consentPhotoRightsChecked ||
      !consentAiChecked
    )
      return;
    setAcceptingConsent(true);
    setError("");
    const { error: consentError } = await getSupabaseBrowserClient().rpc(
      "accept_order_consents",
      {
        p_order_id: order.id,
        p_terms_version: CONSENT_VERSIONS.terms,
        p_privacy_version: CONSENT_VERSIONS.privacy,
        p_ai_notice_version: CONSENT_VERSIONS.aiNotice,
        p_photo_rights_consent_version: CONSENT_VERSIONS.photoRights,
        p_people_policy_version: CONSENT_VERSIONS.peoplePolicy,
        p_consent_accepted: consentTermsChecked,
        p_photo_rights_consent_accepted: consentPhotoRightsChecked,
        p_external_ai_consent_accepted: consentAiChecked,
      },
    );
    if (consentError)
      setError(t("同意内容を記録できませんでした。もう一度お試しください。"));
    else {
      setConsentTermsChecked(false);
      setConsentPhotoRightsChecked(false);
      setConsentAiChecked(false);
      setNotice(
        t("写真・人物の取り扱いと外部サービス利用への同意を記録しました。"),
      );
      await loadOrders();
    }
    setAcceptingConsent(false);
  };

  const startStripeCheckout = async (
    fromConceptSelection = false,
    autoRedirect = true,
  ): Promise<string | null> => {
    if (!APPLICATIONS_OPEN) {
      setError(t("現在、お支払い受付は準備中です。受付開始までお待ちください。"));
      return null;
    }
    if (
      !order ||
      !canOperateOrder ||
      (!fromConceptSelection && order.payment_status !== "invoice_sent") ||
      (fromConceptSelection &&
        !["pending", "invoice_sent"].includes(order.payment_status)) ||
      !consentCurrent ||
      startingPayment
    )
      return null;
    setStartingPayment(true);
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        setError(
          t("ログイン情報を確認できませんでした。もう一度ログインしてください。"),
        );
        return null;
      }
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderId: order.id, locale }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        url?: string;
        paid?: boolean;
        processing?: boolean;
        error?: string;
      };
      if (result.paid) {
        await loadOrders();
        setNotice(t("お支払いは確認済みです。"));
        return null;
      }
      if (result.processing) {
        setNotice(t("入金結果を確認しています。数秒後に自動で反映されます。"));
        window.setTimeout(() => void loadOrders(), 3000);
        return null;
      }
      if (!response.ok || !result.url) {
        if (profile?.role !== "admin") trackEvent("checkout_error", { error_code: response.status >= 500 ? "server_error" : "checkout_unavailable" });
        setError(
          result.error === "applications_paused"
            ? t("現在、お支払い受付は準備中です。受付開始までお待ちください。")
            : result.error === "consent_required"
            ? t("上の同意内容を注文へ記録してから、お支払いへお進みください。")
            : result.error === "order_not_found"
              ? t("この注文を現在のアカウントで確認できませんでした。お申し込み時のアカウントでログインしているかご確認ください。")
              : result.error === "order_lookup_failed"
                ? t("注文情報を確認できませんでした。時間をおいてもう一度お試しください。")
                : result.error === "checkout_storage_unavailable"
                  ? t("決済情報を準備できませんでした。担当者へお問い合わせください。")
                  : result.error === "checkout_is_being_prepared"
                    ? t("決済画面を準備しています。数秒待ってから、もう一度お試しください。")
                    : t("決済画面を開けませんでした。時間をおいてもう一度お試しください。"),
        );
        return null;
      }
      if (autoRedirect && profile?.role !== "admin") trackOnce(`begin-checkout:${order.id}`, () =>
        trackCommerceEvent("begin_checkout", storybookCommerce(order.quoted_price)));
      if (autoRedirect) window.location.assign(result.url);
      return result.url;
    } catch {
      if (profile?.role !== "admin") trackEvent("checkout_error", { error_code: "network_error" });
      setError(t("決済画面を開けませんでした。通信状態をご確認のうえ、もう一度お試しください。"));
      return null;
    } finally {
      setStartingPayment(false);
    }
  };

  const approveReview = async () => {
    if (
      !order ||
      !canOperateOrder ||
      !approvalChecked ||
      !reviewVideoUrl ||
      hasOpenRevisions ||
      !consentCurrent ||
      order.payment_status !== "paid"
    )
      return;
    setApprovingReview(true);
    setError("");
    const { data: sessionData } = await getSupabaseBrowserClient().auth.getSession();
    const accessToken = sessionData.session?.access_token;
    const response = accessToken
      ? await fetch("/api/customer/review-approval", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ orderId: order.id }),
        })
      : null;
    const result = (await response?.json().catch(() => ({}))) as {
      approved?: boolean;
      error?: string;
    };
    if (!response?.ok || !result.approved) {
      setError(
        result.error === "open_revision"
          ? t("対応中の修正依頼があります。反映完了後に確定してください。")
          : result.error === "payment_required"
            ? t("入金確認が完了していません。担当者へご確認ください。")
            : result.error === "consent_required"
              ? t("現在版への同意記録が必要です。内容をご確認ください。")
            : t("映像を確定できませんでした。もう一度お試しください。"),
      );
    } else {
      setApprovalChecked(false);
      setNotice(t("この映像で確定しました。担当者が最終納品の準備を進めます。"));
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setApprovingReview(false);
  };

  const approveSceneStills = async () => {
    if (
      !order ||
      !canOperateOrder ||
      !stillsApprovalChecked ||
      sceneStills.length === 0 ||
      order.status !== "stills_review"
    )
      return;
    setApprovingStills(true);
    setError("");
    const { error: approvalError } = await getSupabaseBrowserClient().rpc(
      "customer_approve_scene_stills",
      { p_order_id: order.id },
    );
    if (approvalError) {
      setError(
        approvalError.message.includes("open stills change")
          ? t("調整のご希望をお預かりしています。新しい絵本ページが公開されるまでお待ちください。")
          : approvalError.message.includes("payment")
            ? t("入金確認が完了していません。担当者へご確認ください。")
            : t("絵本ページを確定できませんでした。もう一度お試しください。"),
      );
    } else {
      setStillsApprovalChecked(false);
      setNotice(
        t("絵本ページと文章を確定しました。この内容で動画制作を開始します。"),
      );
      await notifyAdminFromCustomer(order.id, "stills_approved", `${Date.now()}`);
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setApprovingStills(false);
  };

  const requestStillsChange = async (event: FormEvent) => {
    event.preventDefault();
    if (
      !order ||
      !canOperateOrder ||
      !stillsChangeBody.trim() ||
      stillsChangeMemoryIds.length === 0 ||
      stillsChangeMemoryIds.length > stillsChangesRemaining ||
      sendingStillsChange ||
      stillsApprovalChecked ||
      order.status !== "stills_review"
    )
      return;
    setSendingStillsChange(true);
    setError("");
    const { error: changeError } = await getSupabaseBrowserClient().rpc(
      "request_stills_change",
      {
        p_order_id: order.id,
        p_body: stillsChangeBody.trim(),
        p_memory_ids: stillsChangeMemoryIds,
      },
    );
    if (changeError) {
      setError(
        changeError.message.includes("previous stills change")
          ? t("前回の調整内容を反映しています。新しい絵本ページが届くまでお待ちください。")
          : changeError.message.includes("stills revision scene limit reached")
            ? t("選択した場面数が、残りの絵本ページ修正枠を超えています。")
            : changeError.message.includes("stills revision scenes required")
              ? t("修正する絵本ページを選んでください。")
            : t("調整のご希望を送信できませんでした。もう一度お試しください。"),
      );
    } else {
      const requestedSceneCount = stillsChangeMemoryIds.length;
      setStillsChangeBody("");
      setStillsChangeMemoryIds([]);
      setNotice(
        t("絵本ページ{}場面の調整希望をお送りしました。", requestedSceneCount),
      );
      await notifyAdminFromCustomer(order.id, "stills_change_requested", `${Date.now()}`);
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setSendingStillsChange(false);
  };

  if (!authLoading && fromHome && (!user || giftEntry)) {
    return <StudioWelcome locale={locale} gift={giftEntry} signedIn={Boolean(user)} />;
  }

  if (authLoading || loading || !user)
    return <div className="wizard-loading">{t("制作室を準備しています…")}</div>;

  return (
    <main className="studio-page">
      <header className="studio-header">
        <Link className="brand" href={path("/")} aria-label="WAN MEMORY"><BrandLogo /></Link>
        <nav>
          <CustomerLanguageLink to={locale === "en" ? "ja" : "en"} />
          <Link href={path("/")}>{t("ホーム")}</Link>
          {!readOnlyPreview && <Link href={path("/story")}>{t("新しい相談")}</Link>}
          {profile?.role === "admin" && <Link href="/admin">{t("運営管理")}</Link>}
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.push(path("/"));
            }}
          >{t("ログアウト")}</button>
          <div className="studio-profile-menu" ref={profileMenuRef}>
            <button
              className="avatar"
              type="button"
              aria-label={t("プロフィールメニューを開く")}
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              onClick={() => setProfileMenuOpen((current) => !current)}
            >
              {(profile?.full_name || user.email || "U")
                .slice(0, 1)
                .toUpperCase()}
            </button>
            {profileMenuOpen && (
              <div className="studio-profile-dropdown" role="menu">
                <small>ACCOUNT</small>
                <strong>{profile?.full_name || user.email}</strong>
                {profile?.full_name && <span>{user.email}</span>}
                <AccountDeletion />
              </div>
            )}
          </div>
        </nav>
      </header>
      {received && waitingForConcepts && (
        <div className="received-banner">
          <span aria-hidden="true">✓</span>
          <div>
            <strong>{t("ご相談と写真を受け付けました。")}</strong>
            <p>{t("送信は完了しました。担当者が写真とお話を確認し、2つの物語案をご用意します。準備ができると、この制作室で次のステップへ進めます。")}</p>
          </div>
        </div>
      )}
      {conceptReceipt && (
        <div
          className="concept-receipt-backdrop"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) setConceptReceipt(null);
          }}
        >
          <section
            className="concept-receipt-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="concept-receipt-title"
            aria-describedby="concept-receipt-copy"
          >
            <div className="concept-receipt-film" aria-hidden="true">
              <i />
              <i />
              <span>WM</span>
              <i />
              <i />
            </div>
            <p className="eyebrow">
              SELECTION RECEIVED · PROPOSAL {conceptReceipt.slot}
            </p>
            <h2 id="concept-receipt-title">{t("物語案をお預かりしました。")}</h2>
            <p id="concept-receipt-copy">
              「{conceptReceipt.title}{t("」で制作希望を送信しました。")}{conceptReceipt.checkoutUrl
                ? t("次に、制作を始めるためのお支払いへお進みください。")
                : t("お支払いは不要です。担当者が内容を確認し、そのまま制作を進めます。")}
            </p>
            <aside>
              <strong>{t("制作が始まる前なら変更できます")}</strong>
              <span>{t("制作室が「絵本ページ制作」へ進む前は、もう一方の案を選んで再送信できます。")}</span>
            </aside>
            {conceptReceipt.checkoutUrl ? (
              <>
                <button
                  autoFocus
                  className="button button-primary"
                  type="button"
                  onClick={() => {
                    if (order && profile?.role !== "admin") trackOnce(`begin-checkout:${order.id}`, () =>
                      trackCommerceEvent("begin_checkout", storybookCommerce(order.quoted_price)));
                    window.location.assign(conceptReceipt.checkoutUrl as string);
                  }}
                >{t("お支払いへ進む →")}</button>
                <button
                  className="auth-text-button"
                  type="button"
                  onClick={() => setConceptReceipt(null)}
                >{t("あとで支払う（制作室に戻る）")}</button>
              </>
            ) : (
              <button
                autoFocus
                className="button button-primary"
                type="button"
                onClick={() => setConceptReceipt(null)}
              >{t("制作室に戻る →")}</button>
            )}
          </section>
        </div>
      )}
      <div className="studio-shell">
        <div className="studio-account-bar">
          <div>
            <small>ACCOUNT</small>
            <strong>{profile?.full_name || user.email}</strong>
          </div>
          {orders.length > 1 && (
            <label>
              <span>{t("制作中の動く絵本")}</span>
              <select
                value={selectedOrderId}
                onChange={(event) => {
                  setSelectedOrderId(event.target.value);
                  setDeliveredTab("delivery");
                  setPendingConceptSlot(null);
                  setConceptReceipt(null);
                  setApprovalChecked(false);
                  setStillsApprovalChecked(false);
                  setStillsChangeBody("");
                  setConsentTermsChecked(false);
                  setConsentPhotoRightsChecked(false);
                  setConsentAiChecked(false);
                }}
              >
                {orders.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.pet_name} · {customerPlanName(getMemoryPlan(item.plan_id), locale)} · {item.order_number}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {readOnlyPreview && !canManageDeliveredWebsite && (
          <aside className="studio-preview-banner" role="status">
            <strong>{t("運営用・顧客画面プレビュー")}</strong>
            <span>{t("閲覧専用です。物語案の選択、写真追加、メッセージ、修正、承認、共有設定は操作できません。")}</span>
            <Link href="/admin">{t("運営管理へ戻る")}</Link>
          </aside>
        )}
        {canManageDeliveredWebsite && (
          <aside className="studio-preview-banner studio-website-management-banner" role="status">
            <strong>{t("運営用・完成ホームページ管理")}</strong>
            <span>{t("URL、掲載写真、写真のひとこと、表示順を運営者として更新できます。変更は公開ホームページへ反映されます。")}</span>
            <Link href="/admin">{t("運営管理へ戻る")}</Link>
          </aside>
        )}
        {error && (
          <p className="studio-alert error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="studio-alert" role="status">
            {notice}
            <button type="button" onClick={() => setNotice("")}>
              ×
            </button>
          </p>
        )}

        {!order ? (
          <section className="studio-empty">
            <p className="eyebrow">YOUR STORYBOOK STUDIO</p>
            <h1>
              {profile?.primary_pet_name
                ? t("{}ちゃんの思い出を", profile.primary_pet_name)
                : t("最初の思い出を")}
              <br />{t("聞かせてください。")}</h1>
            <p>{t("お申し込み後、写真の追加から動く絵本のお届けまで、この制作室でご案内します。")}</p>
            <Link className="button button-primary" href={path("/story")}>{t("思い出づくりを始める →")}</Link>
          </section>
        ) : (
          <>
            <div className="studio-top">
              <div>
                <p className="eyebrow">YOUR STORYBOOK STUDIO</p>
                <h1>{order.pet_name}{t("ちゃんの制作室")}</h1>
                <p>{t("写真の追加から完成まで、ひとつずつ進めます。")}</p>
                <small className="studio-plan-summary">
                  {customerPlanName(plan, locale)}{" · "}
                  {t("5つの物語を各5秒で制作 · 完成約40秒 · 絵本{}場面・映像{}場面まで修正", order.stills_revision_limit, order.revision_limit)}
                  {plan.includesLineStickers && t(" · LINEスタンプ8種類つき")}
                </small>
              </div>
              <div className="order-meta">
                <span>ORDER</span>
                <strong>{order.order_number}</strong>
                <small>{t("受付 ")}{formatDate(order.created_at, locale)}</small>
                <small>
                  {order.quoted_price === 0
                    ? t("料金 無料")
                    : t("料金 ¥{}（税込）", new Intl.NumberFormat("ja-JP").format(order.quoted_price))}
                </small>
                <small>{t("お支払い")}{" "}
                  {order.quoted_price === 0 && order.payment_status === "paid"
                    ? t("お支払いは不要です")
                    : order.payment_status === "paid"
                      ? t("入金確認済み")
                      : order.payment_status === "invoice_sent"
                        ? t("ご案内済み")
                        : order.payment_status === "refunded"
                          ? t("返金済み")
                          : t("内容確認後にご案内")}
                </small>
              </div>
            </div>

            {(order.status !== "delivered" || deliveredTab === "materials") && (
            <section className="studio-status">
              <div className="status-copy">
                <span className="status-badge">{t("現在のステップ ")}{currentStep + 1} / {journeySteps.length}
                </span>
                <h2>{t(ORDER_STATUS_LABELS[order.status])}</h2>
                <p>
                  {order.status === "delivered"
                    ? t("完成した動く絵本をいつでもこちらでご覧いただけます。")
                    : waitingForConcepts
                      ? order.photo_analysis_status === "approved"
                        ? t("写真とお話の確認が完了しました。担当者が2つの物語案を準備しています。ご提案が届くと、次のステップへ進めます。")
                        : t("写真とお話の送信は完了しています。担当者が内容を確認し、2つの物語案をご用意します。ご提案が届くと、次の「物語案を選ぶ」ステップが開きます。")
                    : order.status === "concepts_ready"
                      ? t("お預かりした5つの物語をつなぐ2案から、心に近い1案を選んでください。")
                      : order.status === "stills_review"
                        ? t("動画にする前の絵本ページと物語文をご用意しました。内容をご確認ください。")
                        : t("進行が変わると、この制作室でお知らせします。写真の追加や削除は、担当者の素材確認が終わる前まで行えます。")}
                </p>
                {waitingForConcepts && (
                  <aside className="studio-review-waiting" aria-label={t("送信後の流れ")}>
                    <strong>{consentCurrent && order.payment_status !== "invoice_sent" ? t("今は追加の操作は必要ありません。") : t("必要なお手続きは、この画面の案内をご確認ください。")}</strong>
                    <span>{t("送信完了 → 担当者の確認・物語案の準備 → 物語案を選ぶ")}</span>
                    <small>{t("ご確認いただきたいことがある場合は、担当者からメッセージでご連絡します。")}</small>
                  </aside>
                )}
                <span className="estimate">{t("予定完成日：")}{t(formatDate(order.due_date, locale))}
                </span>
              </div>
              <div className="status-visual" aria-hidden="true">
                <div className="reel-circle">
                  <span>WM</span>
                </div>
                <i />
                <i />
                <i />
              </div>
            </section>
            )}

            {order.status === "delivered" && (
              <nav className="delivered-studio-tabs" role="tablist" aria-label={t("完成後の制作室")}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={deliveredTab === "delivery"}
                  onClick={() => setDeliveredTab("delivery")}
                >
                  <small>{plan.includesWebsite ? "DELIVERY & WEBSITE" : "COMPLETE FILM"}</small>
                  <strong>{plan.includesWebsite ? t("お届け・ホームページ") : t("完成映像")}</strong>
                </button>
                {plan.includesWebsite && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={deliveredTab === "film"}
                  onClick={() => setDeliveredTab("film")}
                >
                  <small>COMPLETE FILM</small>
                  <strong>{t("完成映像")}</strong>
                </button>
                )}
                {plan.includesIllustrations && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={deliveredTab === "stills"}
                  onClick={() => setDeliveredTab("stills")}
                >
                  <small>STORYBOOK PAGES</small>
                  <strong>{t("絵本ページ")}</strong>
                </button>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={deliveredTab === "materials"}
                  onClick={() => setDeliveredTab("materials")}
                >
                  <small>PRODUCTION RECORD</small>
                  <strong>{t("物語案・制作素材")}</strong>
                </button>
              </nav>
            )}

            {plan.includesWebsite && (canOperateOrder || canManageDeliveredWebsite) &&
              order.status === "delivered" &&
              deliveredTab === "delivery" && (
              <MemoryShareManager
                key={order.id}
                order={order}
                delivery={delivery}
                assets={assets}
                onChanged={() => loadDetails(order.id)}
              />
            )}

            {!consentCurrent &&
              !["delivered", "cancelled"].includes(order.status) && (
                <aside className="studio-consent-renewal" id="consent-renewal">
                  <div>
                    <p className="eyebrow">CONSENT RECORD</p>
                    <h2>{t("現在の同意内容を確認する")}</h2>
                    <p>{t("制作を続けるため、下の3項目をご確認ください。すべてにチェックして、最後のボタンを押すと注文へ記録されます。")}</p>
                  </div>
                  {canOperateOrder ? (
                    <>
                      <aside className="studio-people-policy-note">
                        <strong>{t("人物が写っている写真について")}</strong>
                        <span>{t("完成作品から人物をすべて除き、愛犬だけの自然な場面として背景を再構成します。")}</span>
                      </aside>
                      <label>
                        <input
                          type="checkbox"
                          checked={consentTermsChecked}
                          onChange={(event) =>
                            setConsentTermsChecked(event.target.checked)
                          }
                        />
                        <span>
                          <Link href={path("/terms")} target="_blank">{t("利用規約")}</Link>
                          （{CONSENT_VERSIONS.terms}）・
                          <Link href={path("/privacy")} target="_blank">{t("プライバシーポリシー")}</Link>
                          （{CONSENT_VERSIONS.privacy}{t("）を確認し、同意します。")}</span>
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={consentPhotoRightsChecked}
                          onChange={(event) =>
                            setConsentPhotoRightsChecked(event.target.checked)
                          }
                        />
                        <span>{t("提出した写真を本サービスの映像制作に使用する権限を持っています。人物が写っている場合は、その方（未成年者の場合は保護者）の了解を得ており、完成作品から人物がすべて除かれることを確認しました（確認文")}{" "}
                          {CONSENT_VERSIONS.photoRights}）。
                        </span>
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={consentAiChecked}
                          onChange={(event) =>
                            setConsentAiChecked(event.target.checked)
                          }
                        />
                        <span>{t("映像制作のため、写真や制作情報が外部AIサービスで処理される場合があることを確認しました。WAN MEMORYが独自のAIモデル学習や広告・ポートフォリオ公開に使用することはありません。外部サービスでの取り扱いは各サービスの条件に基づきます（案内")}{" "}
                          {CONSENT_VERSIONS.aiNotice}）。
                        </span>
                      </label>
                      <button
                        className="button button-primary"
                        type="button"
                        disabled={
                          acceptingConsent ||
                          !consentTermsChecked ||
                          !consentPhotoRightsChecked ||
                          !consentAiChecked
                        }
                        onClick={acceptCurrentConsents}
                      >
                        {acceptingConsent
                          ? t("記録中…")
                          : t("3項目の同意を注文に記録する →")}
                      </button>
                    </>
                  ) : (
                    <span>{t("この表示は顧客画面でのみ操作できます。")}</span>
                  )}
                </aside>
              )}


            {(order.payment_status === "invoice_sent" ||
              paymentResult === "success" ||
              paymentResult === "cancelled") && (
              <section
                className={`studio-payment-card ${order.payment_status === "paid" ? "paid" : ""}`}
                id="payment"
              >
                <div>
                  <p className="eyebrow">PAYMENT</p>
                  <h2>
                    {order.payment_status === "paid"
                      ? t("お支払いを確認しました。")
                      : t("制作料金のお支払い")}
                  </h2>
                  <p>
                    {order.payment_status === "paid"
                      ? t("ありがとうございます。担当者が制作準備を進めます。入金状態は自動で記録されています。")
                      : paymentResult === "success"
                        ? t("入金結果を確認しています。通常は数秒で反映されます。")
                        : paymentResult === "cancelled"
                          ? t("お支払いは完了していません。内容をご確認のうえ、準備ができましたらもう一度お進みください。")
                          : t("ご案内した内容と料金をご確認のうえ、カード決済画面からお支払いください。")}
                  </p>
                </div>
                <dl>
                  <div>
                    <dt>{t("ご注文")}</dt>
                    <dd>{order.order_number}</dd>
                  </div>
                  <div>
                    <dt>{t("制作内容")}</dt>
                    <dd>
                      {customerPlanName(plan, locale)}
                      <small>{t("5つの物語 · 各5秒 · 完成約40秒")}</small>
                      <small>{plan.includesWebsite ? t("絵本ページ・専用ホームページ・LINEスタンプ付き") : t("完成映像をMP4データでお届け")}</small>
                    </dd>
                  </div>
                  <div>
                    <dt>{t("お支払い金額")}</dt>
                    <dd>
                      ¥
                      {new Intl.NumberFormat("ja-JP").format(
                        order.quoted_price,
                      )}{" "}
                      <small>{t("税込")}</small>
                    </dd>
                  </div>
                  <div>
                    <dt>{t("お支払い方法")}</dt>
                    <dd>{t("クレジットカード")}</dd>
                  </div>
                </dl>
                {order.payment_status !== "paid" && (
                  <div className="studio-payment-action">
                    <p>{t("お支払いはStripeの決済画面で行われます。カード番号・セキュリティコードはWAN MEMORYでは保存しません。")}</p>
                    <div>
                      <Link href={path("/legal")} target="_blank">{t("販売条件・キャンセルについて")}</Link>
                      <Link href={path("/terms")} target="_blank">{t("利用規約")}</Link>
                      <Link href={path("/privacy")} target="_blank">{t("プライバシーポリシー")}</Link>
                    </div>
                    <button
                      className="button button-cream"
                      type="button"
                      disabled={
                        !APPLICATIONS_OPEN ||
                        startingPayment ||
                        !canOperateOrder ||
                        !consentCurrent
                      }
                      onClick={() => void startStripeCheckout()}
                    >
                      {!APPLICATIONS_OPEN
                        ? t("お支払い受付は準備中")
                        : startingPayment
                          ? t("決済画面を準備中…")
                          : t("カードで支払う →")}
                    </button>
                    {!APPLICATIONS_OPEN && (
                      <small>{t("現在、サイトからのお支払いは受け付けていません。")}</small>
                    )}
                    {!consentCurrent && (
                      <small>{t("先に上の同意内容を注文へ記録してください。")}</small>
                    )}
                    {readOnlyPreview && (
                      <small>{t("運営プレビューからは決済できません。")}</small>
                    )}
                  </div>
                )}
              </section>
            )}

            {nextAction && (
              <aside className="studio-next-action" aria-label={t("今やること")}>
                <div>
                  <p className="eyebrow">{waitingForConcepts && nextAction.href === "#messages" ? t("確認・準備中 · 今はお待ちください") : t("NEXT ACTION · 今やること")}</p>
                  <h2>{t(nextAction.title)}</h2>
                  <span>{t(nextAction.copy)}</span>
                </div>
                {nextAction.href === "#messages" ? (
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => setChatOpen(true)}
                  >
                    {t(nextAction.label)} →
                  </button>
                ) : (
                  <a className="button button-primary" href={nextAction.href}>
                    {t(nextAction.label)} →
                  </a>
                )}
              </aside>
            )}


            {(order.status !== "delivered" || deliveredTab === "materials") && (
            <>
            <section className="timeline-card desktop-studio-timeline">
              <div className="card-head">
                <div>
                  <p className="eyebrow">PRODUCTION JOURNEY</p>
                  <h2>{t("受付からお届けまで")}</h2>
                </div>
                <span>{t(ORDER_STATUS_LABELS[order.status])}</span>
              </div>
              <ol className="studio-timeline studio-timeline-eight">
                {journeySteps.map(([title, copy], index) => (
                  <li
                    className={index <= currentStep ? "active" : ""}
                    key={title}
                  >
                    <span>
                      {index < currentStep
                        ? "✓"
                        : String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <strong>{t(title)}</strong>
                      <small>{index === journeySteps.length - 1 && !plan.includesWebsite ? t("完成した動く絵本をMP4で納品") : t(copy)}</small>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <details className="timeline-card mobile-studio-timeline">
              <summary>
                <span>
                  <small>PRODUCTION JOURNEY</small>
                  <strong>{t("受付からお届けまで")}</strong>
                </span>
                <i>{t("8つの工程を見る")}</i>
              </summary>
              <ol className="studio-timeline studio-timeline-eight">
                {journeySteps.map(([title, copy], index) => (
                  <li
                    className={index <= currentStep ? "active" : ""}
                    key={title}
                  >
                    <span>
                      {index < currentStep
                        ? "✓"
                        : String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <strong>{t(title)}</strong>
                      <small>{index === journeySteps.length - 1 && !plan.includesWebsite ? t("完成した動く絵本をMP4で納品") : t(copy)}</small>
                    </div>
                  </li>
                ))}
              </ol>
            </details>
            </>
            )}

            {concepts.length > 0 &&
              currentStep >= 2 &&
              (order.status !== "delivered" || deliveredTab === "materials") && (
              <section className="concept-section studio-card" id="concepts">
                <div className="card-head">
                  <div>
                    <p className="eyebrow">CHOOSE YOUR STORY DIRECTION</p>
                    <h2>{t("2つの物語案から、1つを選ぶ")}</h2>
                  </div>
                  <span>
                    {canEditConcept
                      ? t("案を選んだあと、下のボタンで送信します")
                      : t("制作が始まったため選択は確定しています")}
                  </span>
                </div>
                <div className="concept-grid">
                  {concepts.map((concept) => (
                    <button
                      type="button"
                      disabled={!canEditConcept}
                      aria-pressed={effectiveConceptSlot === concept.slot}
                      className={
                        effectiveConceptSlot === concept.slot
                          ? "concept-option selected"
                          : "concept-option"
                      }
                      onClick={() => {
                        setPendingConceptSlot(concept.slot);
                        setError("");
                      }}
                      key={concept.id}
                    >
                      <span className="concept-card-top">
                        <span className="concept-label">
                          CONCEPT {concept.slot}
                        </span>
                        {order.selected_concept_slot === concept.slot && (
                          <span className="concept-sent-tag">{t("送信済み")}</span>
                        )}
                      </span>
                      <strong>{concept.title}</strong>
                      <small>{concept.tone}</small>
                      <p>{concept.summary}</p>
                      <ol>
                        {concept.scenes.map((scene, index) => (
                          <li key={`${concept.id}-${index}`}>
                            <span>{String(index + 1).padStart(2, "0")}</span>
                            {scene}
                          </li>
                        ))}
                      </ol>
                      <i aria-hidden="true">
                        {effectiveConceptSlot === concept.slot ? "✓" : ""}
                      </i>
                    </button>
                  ))}
                </div>
                <div className="concept-confirm">
                  <p>
                    <span>
                      {pendingConcept
                        ? order.selected_concept_slot === pendingConcept.slot
                          ? t("送信済みの構成案")
                          : order.selected_concept_slot
                            ? t("変更する構成案")
                            : t("選択中の構成案")
                        : t("物語案を選択してください")}
                    </span>
                    <strong>
                      {pendingConcept?.title ??
                        t("A・Bどちらかの案を選んでください")}
                    </strong>
                    <small>
                      {canEditConcept
                        ? order.selected_concept_slot
                          ? t("絵本ページの制作へ進む前なら、何度でも変更できます。")
                          : t("カードを選んだだけでは送信されません。")
                        : t("絵本ページの制作へ進んだため、現在の案から変更できません。")}
                    </small>
                  </p>
                  <button
                    className="button button-cream"
                    type="button"
                    disabled={
                      !canEditConcept ||
                      !pendingConcept ||
                      confirmingConcept ||
                      effectiveConceptSlot === order.selected_concept_slot
                    }
                    onClick={confirmConcept}
                  >
                    {confirmingConcept
                      ? t("送信中…")
                      : !canEditConcept
                        ? t("選択は確定しています")
                        : !pendingConcept
                          ? t("案を選んでください")
                          : effectiveConceptSlot === order.selected_concept_slot
                            ? t("この案は送信済みです")
                            : order.selected_concept_slot
                              ? t("この案に変更して送る →")
                              : t("この案で制作希望を送る →")}
                  </button>
                </div>
              </section>
            )}

            {sceneStills.length > 0 &&
              (order.status === "stills_review" ||
                order.stills_approved_at) &&
              (order.status !== "delivered" || (plan.includesIllustrations && deliveredTab === "stills")) && (
                <section className="studio-card stills-review-card" id="stills">
                  <div className="card-head">
                    <div>
                      <p className="eyebrow">STORYBOOK PAGE PREVIEW</p>
                      <h2>
                        {order.stills_approved_at
                          ? t("絵本ページと文章を確定しました。")
                          : t("動画になる絵本ページをご確認ください。")}
                      </h2>
                    </div>
                    <span>
                      {order.stills_approved_at
                        ? t("確定受付 {}", formatDateTime(order.stills_approved_at, locale))
                        : t("絵本ページ修正 残り{}場面 / 全{}場面", stillsChangesRemaining, order.stills_revision_limit)}
                    </span>
                  </div>
                  <p className="stills-review-lead">
                    {order.stills_approved_at
                      ? t("この絵本ページをもとに、小さな動きと物語字幕を加えています。")
                      : t("絵の雰囲気、その子らしさ、場面の内容と、各ページに表示される物語文をご確認ください。")}
                  </p>
                  <div className="stills-grid">
                    {sceneStills.map((asset, index) => (
                      <figure key={asset.id}>
                        <div className="stills-image-frame">
                          {sceneStillUrls[asset.id] ? (
                            <img
                              src={sceneStillUrls[asset.id]}
                              alt={asset.scene_title ?? t("絵本ページ{}", index + 1)}
                              loading="lazy"
                            />
                          ) : (
                            <span className="stills-loading">{t("読み込み中…")}</span>
                          )}
                        </div>
                        <figcaption>
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          <strong>{asset.scene_title ?? t("絵本ページ")}</strong>
                        </figcaption>
                        <p className="stills-story-caption">
                          {asset.story_caption ?? t("物語文を準備しています。")}
                        </p>
                      </figure>
                    ))}
                  </div>
                  {order.status === "stills_review" && canOperateOrder && (
                    <div className="review-approval-panel">
                      <p className="eyebrow">SCENE APPROVAL</p>
                      <h3>{t("この絵本ページと文章で動画制作へ進めますか？")}</h3>
                      {hasOpenStillsChange ? (
                        <aside className="revision-limit-note">
                          <strong>{t("調整のご希望をお預かりしています。")}</strong>
                          <span>{t("担当者が新しい絵本ページを準備中です。公開後にもう一度ご確認ください。")}</span>
                        </aside>
                      ) : (
                        <div className="stills-approval-action">
                          <label>
                            <input
                              type="checkbox"
                              checked={stillsApprovalChecked}
                              onChange={(event) =>
                                setStillsApprovalChecked(event.target.checked)
                              }
                            />
                            <span>{t("表示されている全ページと物語文を確認し、この内容で動画制作へ進むことに同意します。")}</span>
                          </label>
                          <button
                            className="button button-cream"
                            type="button"
                            disabled={!stillsApprovalChecked || approvingStills}
                            onClick={approveSceneStills}
                          >
                            {approvingStills
                              ? t("確定中…")
                              : t("この絵本ページで動画を制作する →")}
                          </button>
                        </div>
                      )}
                      {!hasOpenStillsChange &&
                        (stillsChangesRemaining > 0 ? (
                          <form
                            className={`revision-form stills-change-form${stillsApprovalChecked ? " disabled" : ""}`}
                            data-disabled={stillsApprovalChecked ? "true" : "false"}
                            onSubmit={requestStillsChange}
                          >
                            <p className="stills-change-lead">
                              <strong>{t("調整をご希望の場合")}</strong>
                              <small>{t("修正するページを選び、直したい内容をまとめてください。1ページにつき1場面分を使用します。")}</small>
                            </p>
                            {stillsApprovalChecked && (
                              <p className="stills-change-lock-note" role="status">{t("動画制作への同意を選択しているため、調整入力を停止しています。調整する場合は、上の同意チェックを外してください。")}</p>
                            )}
                            <fieldset
                              className="revision-scene-picker"
                              disabled={stillsApprovalChecked}
                            >
                              <legend>{t("修正する絵本ページ · 残り")}{stillsChangesRemaining}{t("場面")}</legend>
                              <div>
                                {memories.map((memory) => {
                                  const selected =
                                    stillsChangeMemoryIds.includes(memory.id);
                                  const disabled =
                                    !selected &&
                                    stillsChangeMemoryIds.length >=
                                      stillsChangesRemaining;
                                  return (
                                    <label key={memory.id}>
                                      <input
                                        type="checkbox"
                                        checked={selected}
                                        disabled={stillsApprovalChecked || disabled}
                                        onChange={() =>
                                          setStillsChangeMemoryIds((current) =>
                                            selected
                                              ? current.filter(
                                                  (id) => id !== memory.id,
                                                )
                                              : [...current, memory.id],
                                          )
                                        }
                                      />
                                      <span>
                                        STORY {memory.sort_order} · {memory.title}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                              <small>{t("今回 ")}{stillsChangeMemoryIds.length}{t("場面使用 · 送信後の残り")}{Math.max(
                                  0,
                                  stillsChangesRemaining -
                                    stillsChangeMemoryIds.length,
                                )}{t("場面")}</small>
                            </fieldset>
                            <textarea
                              required
                              disabled={stillsApprovalChecked}
                              rows={3}
                              maxLength={3000}
                              value={stillsChangeBody}
                              onChange={(event) =>
                                setStillsChangeBody(event.target.value)
                              }
                              placeholder={t("例：2場面目の背景を、いつもの公園の芝生に近づけてください。")}
                            />
                            <button
                              className="button button-outline"
                              type="submit"
                              disabled={
                                sendingStillsChange ||
                                stillsApprovalChecked ||
                                !stillsChangeBody.trim() ||
                                stillsChangeMemoryIds.length === 0
                              }
                            >
                              {sendingStillsChange
                                ? t("送信中…")
                                : t("{}場面の調整を依頼する →", stillsChangeMemoryIds.length)}
                            </button>
                          </form>
                        ) : (
                          <aside className="revision-limit-note">
                            <strong>{t("絵本ページの修正枠")}{order.stills_revision_limit}{t("場面を使用しました。")}</strong>
                            <span>{t("追加のご希望は、担当者とのメッセージからご相談ください。")}</span>
                          </aside>
                        ))}
                    </div>
                  )}
                  {order.status === "stills_review" && readOnlyPreview && (
                    <div className="review-approval-panel readonly">
                      <strong>{t("顧客画面ではここに「この絵本ページで動画を制作する」が表示されます。")}</strong>
                      <span>{t("運営プレビューからは承認できません。")}</span>
                    </div>
                  )}
                </section>
              )}

            {hasPendingConceptChange && pendingConcept && (
              <aside className="mobile-concept-submit" aria-live="polite">
                <div>
                  <small>CONCEPT {pendingConcept.slot}{t(" を選択中")}</small>
                  <strong>{pendingConcept.title}</strong>
                </div>
                <button
                  className="button button-cream"
                  type="button"
                  disabled={confirmingConcept}
                  onClick={confirmConcept}
                >
                  {confirmingConcept ? t("送信中…") : t("この案で送る →")}
                </button>
              </aside>
            )}

            {reviewAsset && order.status !== "delivered" && (
              <section className="review-video-card" id="review-video">
                <div>
                  <p className="eyebrow">PRE-DELIVERY REVIEW</p>
                  <h2>
                    {order.customer_approved_at
                      ? t("この映像で確定しました。")
                      : t("完成前の映像をご確認ください。")}
                  </h2>
                  <p>
                    {order.status === "revision_requested"
                      ? t("お送りいただいた修正内容を反映しています。新しい確認映像が届くまで、こちらが現在の版です。")
                        : order.customer_approved_at
                          ? t("確定受付 {}。担当者が最終納品の準備を進めています。", formatDateTime(order.customer_approved_at, locale))
                        : t("5つの物語を各5秒でつないだ約40秒の確認映像です。修正を依頼するか、問題がなければ「この映像で確定する」を押してください。")}
                  </p>
                  <div className="revision-allowance">
                    <strong>{t("映像の場面修正")}</strong>
                    <span>{t("残り ")}{revisionsRemaining}{t("場面 / 全")}{order.revision_limit}{t("場面")}</span>
                  </div>
                </div>
                <div className="delivery-player">
                  {reviewVideoUrl ? (
                    <video
                      src={reviewVideoUrl}
                      controls
                      controlsList="nodownload noplaybackrate"
                      disablePictureInPicture
                      playsInline
                      onContextMenu={(event) => event.preventDefault()}
                    />
                  ) : (
                    <span>{t("確認映像を準備しています…")}</span>
                  )}
                  <small>{t("確認専用 · この時点では最終納品ではありません")}</small>
                </div>
                {order.status === "customer_review" && canOperateOrder && (
                  <div className="review-approval-panel">
                    <p className="eyebrow">FINAL APPROVAL</p>
                    <h3>{t("この映像で確定しますか？")}</h3>
                    {hasOpenRevisions ? (
                      <aside className="revision-limit-note">
                        <strong>{t("対応中の修正依頼があります。")}</strong>
                        <span>{t("修正版が公開され、対応完了になるまで確定できません。")}</span>
                      </aside>
                    ) : (
                      <>
                        <label>
                          <input
                            type="checkbox"
                            checked={approvalChecked}
                            disabled={!reviewVideoUrl}
                            onChange={(event) =>
                              setApprovalChecked(event.target.checked)
                            }
                          />
                          <span>{t("現在表示されている確認映像を見て、この内容で最終納品へ進むことに同意します。")}</span>
                        </label>
                        <button
                          className="button button-cream"
                          type="button"
                          disabled={
                            !approvalChecked ||
                            approvingReview ||
                            !reviewVideoUrl ||
                            !consentCurrent ||
                            order.payment_status !== "paid"
                          }
                          onClick={approveReview}
                        >
                          {approvingReview ? t("確定中…") : t("この映像で確定する →")}
                        </button>
                        {!reviewVideoUrl && (
                          <small>{t("確認映像の読み込み完了後に確定できます。")}</small>
                        )}
                        {order.payment_status !== "paid" && (
                          <small>{t("入金確認後に確定できます。担当者へご確認ください。")}</small>
                        )}
                        {!consentCurrent && (
                          <small>{t("上の同意内容を先に注文へ記録してください。")}</small>
                        )}
                      </>
                    )}
                  </div>
                )}
                {order.status === "customer_review" && readOnlyPreview && (
                  <div className="review-approval-panel readonly">
                    <strong>{t("顧客画面ではここに「この映像で確定する」が表示されます。")}</strong>
                    <span>{t("運営プレビューからは承認できません。")}</span>
                  </div>
                )}
              </section>
            )}

            {plan.includesLineStickers && (["customer_review", "revision_requested", "quality_check"].includes(order.status) ||
              (order.status === "delivered" && deliveredTab === "delivery")) && (
              <LineStickerPanel
                order={order}
                delivery={lineStickerDelivery}
                previewUrl={lineStickerPreviewUrl}
                canConsent={canOperateOrder}
                onChanged={() => loadDetails(order.id)}
              />
              )}

            {(order.status !== "delivered" || deliveredTab === "materials") &&
              (order.status === "customer_review" ||
              order.status === "revision_requested" ||
              revisions.length > 0) && (
              <section className="studio-card revision-card" id="revision">
                <div className="card-head">
                  <div>
                    <p className="eyebrow">REVISION REQUEST</p>
                    <h2>{t("映像の修正について")}</h2>
                  </div>
                  <span>{t("映像修正 残り")}{revisionsRemaining}{t("場面 / 全")}{order.revision_limit}{t("場面")}</span>
                </div>
                {revisions.length > 0 && (
                  <div className="revision-history">
                    {revisions.map((revision) => (
                      <article key={revision.id}>
                        <span>
                          {revision.status === "open" ? t("対応中") : t("反映済み")}
                        </span>
                        <strong>
                          {revision.category} · {revision.scene_count ?? 1}{t("場面")}</strong>
                        {(revision.memory_ids?.length ?? 0) > 0 && (
                          <small>
                            {(revision.memory_ids ?? [])
                              .map(
                                (memoryId) =>
                                  memories.find(
                                    (memory) => memory.id === memoryId,
                                  )?.title,
                              )
                              .filter(Boolean)
                              .join(" / ")}
                          </small>
                        )}
                        <p>{revision.body}</p>
                      </article>
                    ))}
                  </div>
                )}
                {order.status === "customer_review" &&
                  canOperateOrder &&
                  revisionsRemaining > 0 &&
                  !hasOpenRevisions && (
                    <form className="revision-form" onSubmit={requestRevision}>
                      <fieldset className="revision-scene-picker">
                        <legend>{t("修正する映像場面 · 残り")}{revisionsRemaining}{t("場面")}</legend>
                        <div>
                          {memories.map((memory) => {
                            const selected = revisionMemoryIds.includes(
                              memory.id,
                            );
                            const disabled =
                              !selected &&
                              revisionMemoryIds.length >= revisionsRemaining;
                            return (
                              <label key={memory.id}>
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  disabled={disabled}
                                  onChange={() =>
                                    setRevisionMemoryIds((current) =>
                                      selected
                                        ? current.filter(
                                            (id) => id !== memory.id,
                                          )
                                        : [...current, memory.id],
                                    )
                                  }
                                />
                                <span>
                                  STORY {memory.sort_order} · {memory.title}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                        <small>{t("今回 ")}{revisionMemoryIds.length}{t("場面使用 · 送信後の残り")}{Math.max(
                            0,
                            revisionsRemaining - revisionMemoryIds.length,
                          )}{t("場面")}</small>
                      </fieldset>
                      <select
                        value={revisionCategory}
                        onChange={(event) =>
                          setRevisionCategory(event.target.value)
                        }
                      >
                        <option value="絵の動き">{t("絵の動き")}</option>
                        <option value="主人公の描かれ方">{t("主人公の描かれ方")}</option>
                        <option value="リード・服・小物">{t("リード・服・小物")}</option>
                        <option value="BGM・字幕">{t("BGM・字幕")}</option>
                        <option value="その他">{t("その他")}</option>
                      </select>
                      <textarea
                        required
                        rows={4}
                        value={revisionBody}
                        onChange={(event) =>
                          setRevisionBody(event.target.value)
                        }
                        placeholder={t("例：リードが2本に見える場面を、1本だけ自然に首輪へつながるよう修正してください。")}
                      />
                      <button
                        className="button button-primary"
                        type="submit"
                        disabled={
                          revisionMemoryIds.length === 0 ||
                          !revisionBody.trim()
                        }
                      >
                        {revisionMemoryIds.length}{t("場面の修正を依頼する →")}</button>
                    </form>
                  )}
                {order.status === "customer_review" &&
                  revisionsRemaining === 0 && (
                    <aside className="revision-limit-note">
                      <strong>{t("映像の修正枠")}{order.revision_limit}{t("場面を使用しました。")}</strong>
                      <span>{t("追加の変更をご希望の場合は、担当者とのメッセージからご相談ください。")}</span>
                    </aside>
                  )}
                {(order.status === "revision_requested" ||
                  hasOpenRevisions) && (
                  <aside className="revision-limit-note">
                    <strong>{t("修正内容をお預かりしています。")}</strong>
                    <span>{t("反映後、新しい確認映像をこの画面でお知らせします。")}</span>
                  </aside>
                )}
                {readOnlyPreview && (
                  <p className="readonly-preview-note">{t("閲覧専用プレビューでは修正を依頼できません。")}</p>
                )}
              </section>
            )}

            {delivery &&
              (order.status !== "delivered" || deliveredTab === "film" || (!plan.includesWebsite && deliveredTab === "delivery")) && (
              <section className="delivery-card" id="delivery">
                <div>
                  <p className="eyebrow light">
                    YOUR MOVING STORYBOOK IS READY
                  </p>
                  <h2>{delivery.title}</h2>
                  <p>
                    {delivery.customer_message ||
                      t("{}ちゃんとの時間を、一冊のような動く物語に仕上げました。", order.pet_name)}
                  </p>
                  {videoDownloadUrl ? (
                    <a
                      className="button button-cream"
                      href={videoDownloadUrl}
                      download={`wan-memory-${order.order_number}.mp4`}
                    >{t("完成映像をダウンロード ↓")}</a>
                  ) : (
                    <button className="button button-cream" type="button" disabled>{t("ダウンロードを準備しています…")}</button>
                  )}
                </div>
                <div className="delivery-player">
                  {videoUrl ? (
                    <video
                      src={videoUrl}
                      controls
                      controlsList="noplaybackrate"
                      disablePictureInPicture
                      playsInline
                    />
                  ) : (
                    <span>{t("映像を準備しています…")}</span>
                  )}
                  <small>{t("MP4形式の完成映像を保存できます")}</small>
                </div>
              </section>
            )}

            {(order.status !== "delivered" || deliveredTab === "materials") && (
              <section className="studio-card" id="materials">
                <div className="card-head">
                  <div>
                    <p className="eyebrow">YOUR DOG &amp; MATERIALS</p>
                    <h2>{t("お預かりした内容")}</h2>
                  </div>
                  <span>
                    {memories.length}{t("件 · ")}{sourceAssets.length}{t("枚")}</span>
                </div>
                <div className="pet-summary">
                  <div className="pet-photo">
                    <span>{order.pet_name.slice(0, 1)}</span>
                  </div>
                  <div>
                    <h3>
                      {order.pet_name}{" "}
                      <small>
                        {order.breed}・{order.age_text}
                      </small>
                    </h3>
                    <p>{t(orderPurpose(order))}</p>
                    <dl>
                      <div>
                        <dt>{t("絵本の雰囲気")}</dt>
                        <dd>{t(order.style)}</dd>
                      </div>
                      <div>
                        <dt>{t("物語・写真")}</dt>
                        <dd>
                          {memories.length}{t("件 · ")}{sourceAssets.length}{t("枚")}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
                {memories.length > 0 && (
                  <div className="studio-memory-list">
                    {memories.map((memory) => {
                      const memoryPhotos = sourceAssets
                        .filter((asset) => asset.memory_id === memory.id)
                        .sort(
                          (a, b) =>
                            (a.memory_photo_sort_order ?? 99) -
                            (b.memory_photo_sort_order ?? 99),
                        );
                      return (
                      <article key={memory.id}>
                        <span>
                          {String(memory.sort_order).padStart(2, "0")}
                        </span>
                        <div>
                          {canManageSourcePhotos ? (
                            <form
                              key={`${memory.id}-${memory.updated_at}`}
                              className="studio-memory-copy-editor"
                              onSubmit={(event) => void saveMemoryCopy(event, memory)}
                            >
                              <label className="wide">
                                <span>{t("思い出のタイトル")}</span>
                                <input
                                  name="title"
                                  required
                                  maxLength={80}
                                  defaultValue={memory.title}
                                />
                              </label>
                              <label>
                                <span>{t("いつ頃（任意）")}</span>
                                <input
                                  name="when_text"
                                  maxLength={120}
                                  defaultValue={memory.when_text ?? ""}
                                />
                              </label>
                              <label>
                                <span>{t("場所（任意）")}</span>
                                <input
                                  name="location"
                                  maxLength={120}
                                  defaultValue={memory.location ?? ""}
                                />
                              </label>
                              <label className="wide">
                                <span>{t("そのときのこと")}</span>
                                <textarea
                                  name="description"
                                  required
                                  rows={4}
                                  maxLength={2000}
                                  defaultValue={memory.description}
                                />
                              </label>
                              <button
                                className="button button-outline wide"
                                type="submit"
                                disabled={Boolean(savingMemoryId)}
                              >
                                {savingMemoryId === memory.id
                                  ? t("文章を保存中…")
                                  : t("文章の変更を保存")}
                              </button>
                            </form>
                          ) : (
                            <>
                              <strong>{memory.title}</strong>
                              <p>{memory.description}</p>
                              <small>
                                {memory.when_text || t("時期指定なし")} ·{" "}
                                {memory.location || t("場所指定なし")}{t(" · 写真")}{memoryPhotos.length}{t("枚")}</small>
                            </>
                          )}
                          <div className="studio-story-photo-grid">
                            {memoryPhotos.map((asset) => (
                              <article key={asset.id}>
                                {sourcePhotoUrls[asset.id] ? (
                                  <a
                                    href={sourcePhotoUrls[asset.id]}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={t("{}の写真を大きく表示", memory.title)}
                                  >
                                    <img
                                      src={sourcePhotoUrls[asset.id]}
                                      alt={t("{}の写真", memory.title)}
                                    />
                                  </a>
                                ) : (
                                  <span>{t("読み込み中")}</span>
                                )}
                                <small>{t("写真")}</small>
                                {canManageSourcePhotos && (
                                  <div className="studio-story-photo-actions">
                                    <button
                                      className="studio-story-photo-delete"
                                      type="button"
                                      disabled={
                                        memoryPhotos.length <= 1 ||
                                        uploading ||
                                        Boolean(deletingPhotoId)
                                      }
                                      title={
                                        memoryPhotos.length <= 1
                                          ? t("写真が1枚必要です")
                                          : t("この写真を削除")
                                      }
                                      onClick={() =>
                                        void deleteStoryPhoto(memory, asset)
                                      }
                                    >
                                      {deletingPhotoId === asset.id
                                        ? t("削除中…")
                                        : t("写真を削除")}
                                    </button>
                                  </div>
                                )}
                              </article>
                            ))}
                          </div>
                          {canAddPhotos && memoryPhotos.length < 3 && (
                            <label
                              htmlFor={`studio-story-photo-input-${memory.id}`}
                              className={
                                uploading
                                  ? "studio-story-photo-add disabled"
                                  : "studio-story-photo-add"
                              }
                              onClick={(event) =>
                                interceptFirstPhotoUpload(
                                  event,
                                  `studio-story-photo-input-${memory.id}`,
                                )
                              }
                            >
                              <input
                                id={`studio-story-photo-input-${memory.id}`}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                                multiple
                                disabled={uploading}
                                onChange={(event) => addPhotos(event, memory)}
                              />
                              <span>{t("＋ この物語に写真を追加")}</span>
                              <small>
                                {uploading
                                  ? t("送信中 {}%", uploadProgress)
                                  : t("{} / 3枚", memoryPhotos.length)}
                              </small>
                            </label>
                          )}
                        </div>
                      </article>
                      );
                    })}
                  </div>
                )}
                {order.message_to_pet && (
                  <blockquote>「{order.message_to_pet}」</blockquote>
                )}
                {order.status === "awaiting_materials" && canOperateOrder ? (
                  <aside className="pending-order-submit">
                    <div>
                      <strong>{t("物語と写真の入力が途中です。")}</strong>
                      <span>{t("項目ごとの写真が分かるように、申込フォームから続きを入力してください。")}</span>
                    </div>
                    <Link className="button button-primary" href={path("/story")}>{t("入力の続きを開く →")}</Link>
                  </aside>
                ) : canOperateOrder ? (
                  <aside
                    className={`photo-change-status ${canManageSourcePhotos ? "editable" : "locked"}`}
                  >
                    <div>
                      <span className="photo-change-status-badge">
                        {order.source_photo_change_open
                          ? t("担当者が写真変更を許可しました")
                          : canManageSourcePhotos
                          ? t("運営確認中・変更できます")
                          : t("写真確定済み")}
                      </span>
                      <strong>
                        {order.source_photo_change_open
                          ? t("現在の決済・制作状況にかかわらず写真と文章を変更できます")
                          : canManageSourcePhotos
                          ? t("STORY SOURCE REVIEWの承認前まで写真と文章を変更できます")
                          : t("STORY SOURCE REVIEWで承認された写真です")}
                      </strong>
                      <p>
                        {order.source_photo_change_open
                          ? t("変更後は担当者が内容を再確認します。写真の追加・削除と、物語の文章修正ができます。")
                          : canManageSourcePhotos
                          ? t("承認されるまでは、この画面から写真の追加・削除と文章の修正ができます。")
                          : t("承認後に変更が必要な場合は、担当者が変更権限を開くと再び編集できます。")}
                      </p>
                    </div>
                  </aside>
                ) : (
                  <p className="readonly-preview-note">{t("閲覧専用プレビューでは写真を変更できません。")}</p>
                )}
              </section>
            )}

            {(order.status !== "delivered" || deliveredTab === "delivery") && (
            <ChatWidget
              order={order}
              currentUserId={user.id}
              canOperate={canOperateOrder}
              messages={messages}
              sending={sendingMessage}
              open={chatOpen}
              onOpenChange={setChatOpen}
              onSend={sendMessage}
              onMessageReceived={(message) =>
                setMessages((current) =>
                  current.some((existing) => existing.id === message.id)
                    ? current
                    : [...current, message],
                )
              }
              onMessagesRead={() =>
                setMessages((current) =>
                  current.map((existing) =>
                    existing.sender_id !== user.id && !existing.read_at
                      ? { ...existing, read_at: new Date().toISOString() }
                    : existing,
                  ),
                )
              }
              onRefreshMessages={() => void loadDetails(order.id)}
            />
            )}

            {plan.includesWebsite && !canOperateOrder &&
              (order.status !== "delivered" || deliveredTab === "delivery") ? (
              delivery && (
                <aside className="studio-card readonly-preview-note">
                  <strong>{t("専用ものがたりサイト")}</strong>
                  <span>{t("納品後は専用ホームページが自動で公開されます。運営プレビューは閲覧専用です。")}</span>
                </aside>
              )
            ) : null}

          </>
        )}
      </div>
      <PhotoUploadGuideDialog
        open={Boolean(pendingPhotoInputId)}
        onClose={() => setPendingPhotoInputId("")}
        onContinue={continueToFirstPhoto}
      />
    </main>
  );
}
