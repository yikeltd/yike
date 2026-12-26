"use client";

/**
 * @deprecated Engine-1 — create/edit routes now use ListingEngine.
 * Kept for FAT rollback until founder confirms parity, then delete (M5).
 * See docs/implementation/ENGINE_1_IMPLEMENTATION.md
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListingDraftBanner } from "./listing-draft-banner";
import {
  ListingPhotoManager,
  type ListingPhotoManagerHandle,
} from "./listing-photo-manager";
import {
  readyPhotoItems,
  stripListingPhotoForPersist,
  type ListingPhotoItem,
} from "./listing-photo-types";
import { ListingPropertyTypePicker } from "./listing-property-type-picker";
import { ListingLocationSearch } from "./listing-location-search";
import { ListingAmenitiesPicker } from "./listing-amenities-picker";
import { transparencyToExtras } from "./listing-transparency-fields";
import { extrasToFeeFormState } from "@/lib/rent-breakdown";
import { ListingInlineFees } from "./listing-inline-fees";
import { MIN_LISTING_IMAGES, MAX_LISTING_IMAGES } from "@/lib/constants";
import { resolvePropertyPhotoSchema } from "@/lib/listing-engine/photo-schema";
import { computeExpiresAt } from "@/lib/listing-lifecycle";
import {
  defaultPaymentPeriodForListingType,
  propertyTypesForListingType,
  type ListingTypeValue,
} from "@/constants/listingTypes";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field-label";
import { Input, Select, Textarea } from "@/components/ui/input";
import { NairaInput } from "@/components/ui/naira-input";
import { SubmitOverlay } from "@/components/ui/submit-overlay";
import { AdBanner } from "@/components/ads/ad-banner";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type {
  AdPlacement,
  FeeTransparencyMode,
  ListingExtras,
  Property,
} from "@/types/database";
import {
  dedupeMediaItems,
  mediaItemsToUrls,
  normalizePropertyMedia,
  sortMediaItemsForStory,
} from "@/lib/media/items";
import { LISTING_LIMIT_REACHED_MESSAGE } from "@/lib/account-control";
import {
  LISTING_SUBMITTED_MESSAGE,
  LISTING_SUBMITTED_SUBTEXT,
} from "@/lib/copy/user-messages";
import { friendlyPublicError } from "@/lib/copy/public-errors";
import {
  BLOCKING_QUALITY_FLAGS,
  moderateListingDraft,
  qualityFlagLabel,
} from "@/lib/listing-quality";
import { PriceConfirmDialog } from "@/components/agent/price-confirm-dialog";
import { ValueDriverPicker } from "@/components/agent/value-driver-picker";
import { ListingWritingAssist } from "@/components/agent/listing-writing-assist";
import type { ListingWritingContext } from "@/lib/listing-writing-assist";
import { softenListingTitle } from "@/lib/title-normalize";
import type { PriceAnalysisResult } from "@/lib/pricing/types";
import {
  clearListingDraft,
  saveListingDraft,
  type ListingDraft,
} from "@/lib/listing-draft";
import {
  isCommercialProperty,
  isLandProperty,
  showRoomFields,
} from "@/lib/listing-field-rules";
import {
  amenitiesSectionLabel,
  descriptionPlaceholder,
  listingStepSubheading,
  listingStepTitle,
  locationCopy,
  paymentPeriodLabel,
  paymentPeriodsForListingType,
  priceFieldCopy,
  titleFieldHint,
  titlePlaceholder,
  validatePriceMessage,
  validateTitleMessage,
  valueDriverCategoriesFor,
  valueDriversSectionTitle,
} from "@/lib/listing-form-copy";
import { cn } from "@/lib/utils";
import { parseNairaAmount } from "@/lib/naira-input";
import {
  FetchTimeoutError,
  fetchWithTimeout,
  SUBMIT_TIMEOUT_MESSAGE,
} from "@/lib/fetch-timeout";
import {
  analyzeListingSpam,
  moderationFlagsFromSpam,
} from "@/lib/listing-spam-guard";
import {
  clearListingSubmitIdempotencyKey,
  clearPendingListingId,
  getListingSubmitIdempotencyKey,
  getPendingListingId,
  logListingSubmit,
  setPendingListingId,
} from "@/lib/listing-submit-log";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { WhatsAppVerificationModal } from "@/components/profile/whatsapp-verify-modal";
import { WHATSAPP_VERIFY_COPY } from "@/lib/whatsapp-verification/copy";
import { getWhatsappNumber } from "@/lib/whatsapp-verification/profile";
import type { Profile } from "@/types/database";

const TOTAL_SUBMIT_TIMEOUT_MS = 5 * 60_000;
const DB_INSERT_TIMEOUT_MS = 15_000;
const SUBMIT_GUARD_TIMEOUT_MS = 20_000;
const PRICING_ANALYZE_TIMEOUT_MS = 8_000;

const STEPS = [
  { n: 1, title: "Listing type" },
  { n: 2, title: "Property details" },
  { n: 3, title: "Location" },
  { n: 4, title: "Photos & submit" },
] as const;

const PRIMARY_DEAL_OPTIONS = [
  { id: "rent", label: "Rent", listingType: "rent" as ListingTypeValue },
  { id: "buy", label: "Buy", listingType: "sale" as ListingTypeValue },
  {
    id: "land",
    label: "Land",
    listingType: "sale" as ListingTypeValue,
    propertyType: "land",
  },
  {
    id: "commercial",
    label: "Shop / Office",
    listingType: "rent" as ListingTypeValue,
    propertyType: "shop",
  },
] as const;

const MORE_DEAL_OPTIONS = [
  { id: "lease", label: "Lease", listingType: "lease" as ListingTypeValue },
  { id: "shortlet", label: "Shortlet", listingType: "shortlet" as ListingTypeValue },
] as const;

type ListingFormProps = {
  agentId: string;
  initial?: Property;
  initialValueDriverKeys?: string[];
  activeCount?: number;
  listingLimit?: number | null;
  listingFormAd?: AdPlacement | null;
  profile?: Pick<
    Profile,
    | "whatsapp"
    | "phone"
    | "whatsapp_verification_status"
    | "whatsapp_verified_at"
  > | null;
};

async function syncValueDrivers(listingId: string, driverKeys: string[]) {
  await fetch(`/api/agent/listings/${listingId}/value-drivers`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ driverKeys }),
  });
}

function extrasToTransparency(initial?: Property | null) {
  if (!initial?.extras) return { values: {}, modes: {} };
  return extrasToFeeFormState(initial.extras);
}

export function ListingForm({
  agentId,
  initial,
  initialValueDriverKeys = [],
  activeCount = 0,
  listingLimit,
  listingFormAd = null,
  profile = null,
}: ListingFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const photoManagerRef = useRef<ListingPhotoManagerHandle>(null);
  const submitInFlightRef = useRef<Promise<void> | null>(null);
  const afterWhatsappVerifyRef = useRef<(() => void) | null>(null);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState(() =>
    getWhatsappNumber(profile ?? {})
  );
  const isEdit = Boolean(initial);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("Submitting…");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [showDraftBanner, setShowDraftBanner] = useState(true);

  const [listingType, setListingType] = useState<ListingTypeValue>(
    (initial?.listing_type as ListingTypeValue) ?? "rent"
  );
  const [propertyType, setPropertyType] = useState(() => {
    if (initial?.property_type) return initial.property_type;
    const options = propertyTypesForListingType(
      (initial?.listing_type as ListingTypeValue) ?? "rent"
    );
    return options[0]?.value ?? "flat";
  });
  const [title, setTitle] = useState(initial?.title ?? "");
  const [price, setPrice] = useState(initial?.price ? String(initial.price) : "");
  const [paymentPeriod, setPaymentPeriod] = useState<string>(
    initial?.payment_period ?? defaultPaymentPeriodForListingType("rent")
  );
  const [bedrooms, setBedrooms] = useState(
    initial?.bedrooms != null && initial.bedrooms > 0 ? String(initial.bedrooms) : ""
  );
  const [bathrooms, setBathrooms] = useState(
    initial?.bathrooms != null && initial.bathrooms > 0 ? String(initial.bathrooms) : ""
  );
  const [toilets, setToilets] = useState(
    initial?.toilets != null && initial.toilets > 0 ? String(initial.toilets) : ""
  );

  const [state, setState] = useState(initial?.state ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [area, setArea] = useState(initial?.area ?? "");

  const [mediaItems, setMediaItems] = useState<ListingPhotoItem[]>(() =>
    initial ? normalizePropertyMedia(initial) : []
  );
  const [amenities, setAmenities] = useState<string[]>(
    initial?.extras?.amenities ?? []
  );
  const [valueDriverKeys, setValueDriverKeys] = useState<string[]>(
    initialValueDriverKeys
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [videoUrl, setVideoUrl] = useState(initial?.video_url ?? "");

  const initTransparency = extrasToTransparency(initial);
  const [feeValues, setFeeValues] = useState(initTransparency.values);
  const [feeModes, setFeeModes] = useState(initTransparency.modes);

  const [moreDealsOpen, setMoreDealsOpen] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [priceDialog, setPriceDialog] = useState<{
    analysis: PriceAnalysisResult;
    price: number;
    paymentPeriod: string;
    payload: Record<string, unknown>;
    isEdit: boolean;
    propertyId?: string;
  } | null>(null);

  const listingPlan = initial?.listing_plan ?? "free";
  const showRooms = showRoomFields(propertyType, listingType);
  const land = isLandProperty(propertyType);
  const commercial = isCommercialProperty(propertyType);
  const noRoomCounts = land || commercial;

  const paymentPeriodOptions = useMemo(
    () => paymentPeriodsForListingType(listingType),
    [listingType]
  );
  const priceCopy = useMemo(
    () => priceFieldCopy(listingType, paymentPeriod),
    [listingType, paymentPeriod]
  );
  const locationHints = useMemo(
    () => locationCopy(listingType, propertyType),
    [listingType, propertyType]
  );
  const valueDriverCategories = useMemo(
    () => valueDriverCategoriesFor(listingType, propertyType),
    [listingType, propertyType]
  );
  const titleHint = useMemo(
    () => titleFieldHint(listingType, propertyType),
    [listingType, propertyType]
  );
  const writingContext = useMemo<ListingWritingContext>(
    () => ({
      listingType,
      propertyType,
      bedrooms,
      bathrooms,
      city,
      area,
      state,
      amenities,
      valueDriverKeys,
    }),
    [
      listingType,
      propertyType,
      bedrooms,
      bathrooms,
      city,
      area,
      state,
      amenities,
      valueDriverKeys,
    ]
  );

  useEffect(() => {
    setPropertyType((prev) => {
      const options = propertyTypesForListingType(listingType);
      if (options.some((o) => o.value === prev)) return prev;
      return options[0]?.value ?? "flat";
    });
    const allowed = paymentPeriodsForListingType(listingType).map((p) => p.value);
    setPaymentPeriod((prev) => {
      if (prev && allowed.includes(prev as (typeof allowed)[number])) return prev;
      return defaultPaymentPeriodForListingType(listingType);
    });
  }, [listingType]);

  useEffect(() => {
    if (!commercial) return;
    setBedrooms("");
    setBathrooms("");
    setToilets("");
  }, [commercial, propertyType]);

  const buildDraft = useCallback((): ListingDraft => {
    return {
      version: 1,
      agentId,
      updatedAt: Date.now(),
      step,
      listingType,
      propertyType,
      title,
      price,
      paymentPeriod,
      bedrooms,
      bathrooms,
      toilets,
      state,
      city,
      area,
      landmark: "",
      addressHint: "",
      description,
      videoUrl,
      amenities,
      valueDriverKeys,
      mediaItems,
      transparency: feeValues,
      feeModes,
    };
  }, [
    agentId,
    step,
    listingType,
    propertyType,
    title,
    price,
    paymentPeriod,
    bedrooms,
    bathrooms,
    toilets,
    state,
    city,
    area,
    description,
    videoUrl,
    amenities,
    valueDriverKeys,
    mediaItems,
    feeValues,
    feeModes,
  ]);

  useEffect(() => {
    if (isEdit) return;
    const t = window.setTimeout(() => saveListingDraft(buildDraft()), 1200);
    return () => window.clearTimeout(t);
  }, [buildDraft, isEdit]);

  function applyDraft(draft: ListingDraft) {
    setStep(Math.min(4, draft.step));
    setListingType(draft.listingType);
    setPropertyType(draft.propertyType);
    setTitle(draft.title);
    setPrice(draft.price);
    setPaymentPeriod(draft.paymentPeriod);
    setBedrooms(draft.bedrooms);
    setBathrooms(draft.bathrooms);
    setToilets(draft.toilets);
    setState(draft.state);
    setCity(draft.city);
    setArea(draft.area);
    setDescription(draft.description);
    setVideoUrl(draft.videoUrl);
    setAmenities(draft.amenities);
    setValueDriverKeys(draft.valueDriverKeys);
    setMediaItems(draft.mediaItems);
    setFeeValues(draft.transparency);
    setFeeModes(draft.feeModes as Record<string, FeeTransparencyMode>);
    setShowDraftBanner(false);
  }

  function dismissDraftForNewListing() {
    clearListingDraft();
    setShowDraftBanner(false);
  }

  function applyDealOption(
    listingTypeValue: ListingTypeValue,
    nextPropertyType?: string,
    autoAdvance = false
  ) {
    if (!isEdit && step === 1 && showDraftBanner) {
      dismissDraftForNewListing();
    }
    setListingType(listingTypeValue);
    setPaymentPeriod(defaultPaymentPeriodForListingType(listingTypeValue));
    if (nextPropertyType) {
      setPropertyType(nextPropertyType);
    } else {
      const options = propertyTypesForListingType(listingTypeValue);
      setPropertyType(options[0]?.value ?? "flat");
    }
    if (!isEdit && autoAdvance && step === 1) {
      setError("");
      setStep(2);
    }
  }

  function showStep(n: number) {
    return isEdit || step === n;
  }

  function editSectionHeading(n: number) {
    if (!isEdit) return null;
    return (
      <h2 className="text-sm font-bold text-navy">
        {listingStepTitle(n, listingType, propertyType)}
      </h2>
    );
  }

  function validateStep(n: number): string | null {
    if (n === 1) {
      if (!listingType) return "Choose what you are listing.";
    }
    if (n === 2) {
      if (!title.trim()) return validateTitleMessage(listingType, propertyType);
      if (!propertyType) return "Choose a property type.";
      const p = parseNairaAmount(price);
      if (!p) return validatePriceMessage(listingType, paymentPeriod);
    }
    if (n === 3) {
      if (!city.trim()) return "Pick a city or area from search.";
      if (!state.trim()) return "Pick a city or area from search.";
    }
    if (n === 4) {
      const ready = readyPhotoItems(mediaItems);
      const readyCount = mediaItemsToUrls(ready).length;
      const failedCount = mediaItems.filter((i) => i.upload_status === "error").length;
      if (mediaItems.some((i) => i.upload_status === "uploading")) {
        return "Wait for photos to finish uploading.";
      }
      if (readyCount > MAX_LISTING_IMAGES) {
        return "Maximum is 20 photos.";
      }
      if (readyCount < MIN_LISTING_IMAGES && failedCount > 0) {
        return "Minimum is 2 photos.";
      }
      if (readyCount < MIN_LISTING_IMAGES) {
        return "Minimum is 2 photos.";
      }
    }
    return null;
  }

  function goNext() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => Math.min(4, s + 1));
  }

  function goBack() {
    setError("");
    setStep((s) => Math.max(1, s - 1));
  }

  function readHiddenFormFields(): {
    address_hint: string | null;
    landmark: string | null;
  } {
    const form = formRef.current;
    if (!form) return { address_hint: null, landmark: null };
    const fd = new FormData(form);
    return {
      address_hint: String(fd.get("address_hint") ?? "").trim() || null,
      landmark: String(fd.get("landmark") ?? "").trim() || null,
    };
  }

  function buildMediaPayload(): {
    media_items: ReturnType<typeof sortMediaItemsForStory>;
    media_urls: string[];
  } {
    const persisted = readyPhotoItems(mediaItems).map(stripListingPhotoForPersist);
    const media_items = sortMediaItemsForStory(dedupeMediaItems(persisted));
    const media_urls = mediaItemsToUrls(media_items).filter(
      (u) => u.startsWith("http")
    );
    return { media_items, media_urls };
  }

  async function requestListingCreate(body: Record<string, unknown>) {
    return fetchWithTimeout("/api/agent/listings/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      timeoutMs: DB_INSERT_TIMEOUT_MS,
    });
  }

  function openWhatsappVerification(retry: () => void) {
    afterWhatsappVerifyRef.current = retry;
    setWhatsappModalOpen(true);
  }

  function handleWhatsappApiBlock(
    data: { error?: string; code?: string },
    retry: () => void
  ): boolean {
    if (data.code === "whatsapp_verification_required") {
      setError("");
      setLoading(false);
      openWhatsappVerification(retry);
      return true;
    }
    if (data.code === "phone_verification_required" || data.code === "seller_profile_required") {
      setError("");
      setLoading(false);
      window.location.href = "/agent/verify";
      return true;
    }
    return false;
  }

  function runBackgroundListingTasks(listingId: string, payload: Record<string, unknown>) {
    void syncValueDrivers(listingId, valueDriverKeys);
    void fetch("/api/notifications/email/listing-submitted", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId: listingId }),
    });
    void fetch("/api/agent/listings/duplicate-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId: listingId }),
    });
  }

  async function persistListing(
    payload: Record<string, unknown>,
    priceMeta?: {
      analysis: PriceAnalysisResult;
      confirmed: boolean;
    }
  ) {
    const startedAt = Date.now();
    setLoading(true);
    setSubmitMessage(initial ? "Saving…" : "Saving your listing…");

    const pricingFields = priceMeta
      ? {
          price_confidence_score: priceMeta.analysis.confidence_score,
          price_anomaly_level: priceMeta.analysis.anomaly_level,
          price_anomaly_reason: priceMeta.analysis.reason,
          market_price_snapshot: priceMeta.analysis.market_snapshot,
          price_review_status: priceMeta.confirmed
            ? "confirmed_by_agent"
            : priceMeta.analysis.price_review_status,
        }
      : {};

    try {
      logListingSubmit({ stage: "listing_insert_started", userId: agentId });

      if (initial) {
        const res = await requestListingCreate({
          listingId: initial.id,
          payload,
          pricingFields,
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          code?: string;
          listingId?: string;
        };
        if (!res.ok) {
          if (
            handleWhatsappApiBlock(data, () => {
              void persistListing(payload, priceMeta);
            })
          ) {
            return;
          }
          throw new Error(data.error || "Could not save listing. Please try again.");
        }
        void syncValueDrivers(initial.id, valueDriverKeys);
        void fetch("/api/notifications/email/listing-submitted", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ propertyId: initial.id }),
        });
        if (priceMeta?.confirmed) {
          void fetch("/api/pricing/confirm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              propertyId: initial.id,
              price: payload.price,
              ...pricingFields,
            }),
          });
        }
        logListingSubmit({
          stage: "listing_submit_completed",
          userId: agentId,
          listingId: initial.id,
          photoCount: Array.isArray(payload.media_urls)
            ? payload.media_urls.length
            : undefined,
          durationMs: Date.now() - startedAt,
        });
        router.push("/agent/listings");
        return;
      }

      if (typeof listingLimit === "number" && activeCount >= listingLimit) {
        setError(LISTING_LIMIT_REACHED_MESSAGE);
        return;
      }

      const pendingId = getPendingListingId(agentId);
      void getListingSubmitIdempotencyKey(agentId);

      let res = await requestListingCreate({
        listingId: pendingId ?? undefined,
        payload,
        pricingFields,
      });

      if (!res.ok && pendingId) {
        clearPendingListingId(agentId);
        res = await requestListingCreate({ payload, pricingFields });
      }
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        listingId?: string;
      };

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("Your session expired. Please log in again.");
        }
        if (
          handleWhatsappApiBlock(data, () => {
            void persistListing(payload, priceMeta);
          })
        ) {
          return;
        }
        logListingSubmit({
          stage: "listing_insert_failed",
          userId: agentId,
          errorCode: String(res.status),
          message: data.error,
          durationMs: Date.now() - startedAt,
        });
        throw new Error(data.error || "Could not save listing. Please try again.");
      }

      const listingId = data.listingId;
      if (!listingId) {
        throw new Error("Could not save listing. Please try again.");
      }

      setSubmitMessage("Almost done…");
      logListingSubmit({
        stage: "listing_insert_success",
        userId: agentId,
        listingId,
        photoCount: Array.isArray(payload.media_urls)
          ? payload.media_urls.length
          : undefined,
        durationMs: Date.now() - startedAt,
      });

      runBackgroundListingTasks(listingId, payload);

      if (priceMeta?.confirmed) {
        void fetch("/api/pricing/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            propertyId: listingId,
            price: payload.price,
            ...pricingFields,
          }),
        });
      }

      clearListingDraft();
      clearPendingListingId(agentId);
      clearListingSubmitIdempotencyKey(agentId);
      logListingSubmit({
        stage: "listing_submit_completed",
        userId: agentId,
        listingId,
        photoCount: Array.isArray(payload.media_urls)
          ? payload.media_urls.length
          : undefined,
        durationMs: Date.now() - startedAt,
      });
      setSuccess(true);
    } catch (e) {
      const isTimeout =
        e instanceof FetchTimeoutError ||
        (e instanceof DOMException && e.name === "AbortError");
      const message = isTimeout
        ? SUBMIT_TIMEOUT_MESSAGE
        : e instanceof Error
          ? e.message
          : "Could not save listing. Please try again.";
      setError(
        message.includes("session expired")
          ? message
          : friendlyPublicError(message, "Could not save listing. Please try again.")
      );
      logListingSubmit({
        stage: isTimeout ? "listing_submit_timeout" : "listing_submit_failed",
        userId: agentId,
        photoCount: Array.isArray(payload.media_urls)
          ? payload.media_urls.length
          : undefined,
        durationMs: Date.now() - startedAt,
        errorCode: isTimeout ? "timeout" : "persist_failed",
        message: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setLoading(false);
      setSubmitMessage("Submitting…");
    }
  }

  async function executeSubmit(e: React.FormEvent<HTMLFormElement>) {
    const startedAt = Date.now();
    let deferredToPriceDialog = false;
    setError("");
    setLoading(true);
    setSubmitMessage(isEdit ? "Saving…" : "Submitting…");
    logListingSubmit({
      stage: "listing_submit_started",
      userId: agentId,
      photoCount: mediaItems.length,
    });

    try {
      if (!isSupabaseConfigured()) {
        setError("Supabase is not connected. Add env vars to publish listings.");
        return;
      }

      for (let s = 1; s <= 4; s++) {
        const err = validateStep(s);
        if (err && s < 4) {
          if (!isEdit) setStep(s);
          setError(err);
          return;
        }
      }

      if (honeypot.trim()) {
        return;
      }

      setSubmitMessage("Uploading photos…");
      logListingSubmit({ stage: "photo_upload_started", userId: agentId, photoCount: mediaItems.length });
      const uploadWait = await photoManagerRef.current?.waitForUploads({
        timeoutMs: TOTAL_SUBMIT_TIMEOUT_MS,
        onProgress: (done, total) => {
          setSubmitMessage(`Uploading photos ${Math.min(done + 1, total)}/${total}…`);
        },
      });
      logListingSubmit({ stage: "photo_upload_completed", userId: agentId, photoCount: mediaItems.length });

      const failedUploads = mediaItems.filter((i) => i.upload_status === "error").length;
      if (uploadWait && !uploadWait.ok) {
        const uploadErr = uploadWait.error ?? "";
        if (failedUploads > 0) {
          setError(
            uploadErr.includes("taking too long")
              ? uploadErr
              : "Some photos could not upload. Please retry or remove the failed photos."
          );
        } else {
          setError(uploadErr || "Wait for photos to finish uploading.");
        }
        logListingSubmit({
          stage: "photo_upload_failed",
          userId: agentId,
          photoCount: mediaItems.length,
          message: uploadErr,
        });
        return;
      }
      logListingSubmit({
        stage: "photo_upload_success",
        userId: agentId,
        photoCount: mediaItems.length,
      });

      for (let s = 1; s <= 4; s++) {
        const err = validateStep(s);
        if (err) {
          if (!isEdit) setStep(s);
          setError(err);
          return;
        }
      }

      const spam = analyzeListingSpam({ title, description });
      if (spam.block) {
        setError(spam.reason ?? "Could not submit listing. Please try again.");
        return;
      }
      const spamModerationFlags = moderationFlagsFromSpam(spam.flags);

      setSubmitMessage("Submitting…");
      let guardModerationFlags: string[] = [];
      try {
        const guardRes = await fetchWithTimeout("/api/agent/listings/submit-guard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ honeypot, title, description }),
          timeoutMs: SUBMIT_GUARD_TIMEOUT_MS,
        });
        const guardData = (await guardRes.json().catch(() => ({}))) as {
          error?: string;
          moderationFlags?: string[];
        };
        if (!guardRes.ok) {
          if (guardRes.status === 401) {
            setError("Your session expired. Please log in again.");
            return;
          }
          if (guardRes.status === 429) {
            setError(guardData.error || "Too many submissions. Please wait and try again.");
            return;
          }
          logListingSubmit({
            stage: "listing_submit_failed",
            userId: agentId,
            errorCode: `guard_${guardRes.status}`,
            message: guardData.error,
          });
          setError(guardData.error || "Could not save listing. Please try again.");
          return;
        }
        guardModerationFlags = guardData.moderationFlags ?? [];
        logListingSubmit({ stage: "profile_checked", userId: agentId });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          logListingSubmit({
            stage: "profile_checked",
            userId: agentId,
            errorCode: "submit_guard_skipped_timeout",
            durationMs: Date.now() - startedAt,
          });
        }
      }

      logListingSubmit({ stage: "local_validation_passed", userId: agentId });

      const mergedModerationFlags = [
        ...new Set([...spamModerationFlags, ...guardModerationFlags]),
      ];

      const priceNum = parseNairaAmount(price) ?? 0;
      const { media_items, media_urls } = buildMediaPayload();

      if (media_urls.length < MIN_LISTING_IMAGES) {
        const failed = mediaItems.filter((i) => i.upload_status === "error").length;
        setError(
          failed > 0
            ? "Some photos could not upload. Please retry or remove the failed photos."
            : "Minimum is 2 photos."
        );
        return;
      }

      const { address_hint, landmark } = readHiddenFormFields();

      const softened = softenListingTitle(title);
      const qualityFlags = moderateListingDraft({
        title: softened,
        description,
        price: priceNum,
        city,
        listing_type: listingType,
        media_urls,
      });
      const blocking = qualityFlags.filter((f) =>
        BLOCKING_QUALITY_FLAGS.includes(f)
      );
      if (blocking.length > 0) {
        setError(
          `Please fix before submitting: ${blocking.map(qualityFlagLabel).join(", ")}.`
        );
        return;
      }

      const transparencyExtras = transparencyToExtras(
        listingType,
        feeValues,
        feeModes
      );
      const extras: ListingExtras = {
        ...transparencyExtras,
        amenities: amenities.length > 0 ? amenities : undefined,
      };

      const payload = {
        agent_id: agentId,
        title: softened,
        description: description || null,
        listing_type: listingType,
        property_type: propertyType,
        bedrooms: noRoomCounts ? 0 : Number(bedrooms || 0),
        bathrooms: noRoomCounts ? 0 : Number(bathrooms || 0),
        toilets: noRoomCounts ? 0 : Number(toilets || 0),
        price: priceNum,
        payment_period: paymentPeriod,
        state,
        city,
        area,
        address_hint,
        landmark,
        media_urls,
        media_items,
        video_url: videoUrl || null,
        extras,
        status: "pending",
        moderation_flags:
          mergedModerationFlags.length > 0 ? mergedModerationFlags : undefined,
        listing_plan: listingPlan,
        ...(() => {
          const { expiresAt, durationDays } = computeExpiresAt(listingPlan);
          return {
            expires_at: expiresAt,
            listing_duration_days: durationDays,
            published_at: initial?.published_at ?? new Date().toISOString(),
          };
        })(),
      };

      void getListingSubmitIdempotencyKey(agentId);

      let priceMeta: { analysis: PriceAnalysisResult; confirmed: boolean } | undefined;
      try {
        const analyzeRes = await fetchWithTimeout("/api/pricing/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            state,
            city,
            area,
            property_type: propertyType,
            listing_type: listingType,
            price: priceNum,
            bedrooms: noRoomCounts ? 0 : Number(bedrooms || 0),
          }),
          timeoutMs: PRICING_ANALYZE_TIMEOUT_MS,
        });
        if (analyzeRes.ok) {
          const { analysis } = (await analyzeRes.json()) as {
            analysis: PriceAnalysisResult;
          };
          if (analysis.requires_agent_confirmation) {
            deferredToPriceDialog = true;
            setLoading(false);
            setPriceDialog({
              analysis,
              price: priceNum,
              paymentPeriod,
              payload,
              isEdit: Boolean(initial),
              propertyId: initial?.id,
            });
            return;
          }
          priceMeta = { analysis, confirmed: false };
        }
      } catch {
        /* price check is optional — never block submit */
      }

      await persistListing(payload, priceMeta);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not submit listing. Please try again.";
      setError(friendlyPublicError(message, "Could not submit listing. Please try again."));
      logListingSubmit({
        stage: "listing_submit_failed",
        userId: agentId,
        errorCode: "unexpected",
        message,
        durationMs: Date.now() - startedAt,
      });
    } finally {
      if (!deferredToPriceDialog) {
        setLoading(false);
        setSubmitMessage("Submitting…");
      }
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitInFlightRef.current) {
      return submitInFlightRef.current;
    }
    const task = executeSubmit(e).finally(() => {
      submitInFlightRef.current = null;
    });
    submitInFlightRef.current = task;
    return task;
  }

  if (success) {
    return (
      <div className="flex flex-col items-center rounded-2xl bg-elevated px-6 py-12 text-center shadow-float">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gold/20 text-2xl text-navy">
          ✓
        </div>
        <p className="mt-4 text-lg font-bold text-navy">
          {LISTING_SUBMITTED_MESSAGE}
        </p>
        <p className="mt-2 max-w-sm text-sm text-muted">{LISTING_SUBMITTED_SUBTEXT}</p>
        <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
          <Link
            href="/agent/listings"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-gold text-sm font-semibold text-navy shadow-sm"
          >
            View my listings
          </Link>
          <Link
            href="/agent/listings/property"
            className="flex h-12 w-full items-center justify-center rounded-xl text-sm font-semibold text-navy hover:bg-surface"
          >
            Post another property
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <WhatsAppVerificationModal
        open={whatsappModalOpen}
        onOpenChange={setWhatsappModalOpen}
        phoneNumber={whatsappPhone}
        onNumberUpdated={setWhatsappPhone}
        onVerified={() => {
          const retry = afterWhatsappVerifyRef.current;
          afterWhatsappVerifyRef.current = null;
          retry?.();
        }}
      />
      {priceDialog && (
        <PriceConfirmDialog
          analysis={priceDialog.analysis}
          price={priceDialog.price}
          paymentPeriod={priceDialog.paymentPeriod}
          busy={loading}
          onEdit={() => setPriceDialog(null)}
          onConfirm={() => {
            const pending = priceDialog;
            setPriceDialog(null);
            void persistListing(pending.payload, {
              analysis: pending.analysis,
              confirmed: true,
            });
          }}
        />
      )}
      <SubmitOverlay show={loading} message={submitMessage} />

      {!isEdit ? (
        <>
          <div className="mb-3 flex items-center gap-1">
            {STEPS.map((s) => (
              <div
                key={s.n}
                className={cn(
                  "h-1 flex-1 rounded-full transition-colors",
                  s.n <= step ? "bg-gold" : "bg-navy/10"
                )}
                aria-hidden
              />
            ))}
          </div>
          <p className="mb-2 text-xs font-semibold text-muted">
            Step {step} of 4 · {listingStepTitle(step, listingType, propertyType)}
          </p>
        </>
      ) : null}

      {!isEdit && showDraftBanner && step === 1 ? (
        <ListingDraftBanner
          agentId={agentId}
          onContinue={(draft) => applyDraft(draft)}
          onDeleted={() => setShowDraftBanner(false)}
        />
      ) : null}

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className={cn("listing-form-pad space-y-5", isEdit && "space-y-8")}
      >
        {showStep(1) && (
          <section className={cn("space-y-3", isEdit && "rounded-2xl border border-navy/8 bg-elevated p-4")}>
            {editSectionHeading(1)}
            <p className={cn("text-sm font-bold text-navy", isEdit && "sr-only")}>
              What are you listing?
            </p>
            <div className="grid grid-cols-2 gap-2">
              {PRIMARY_DEAL_OPTIONS.map((option) => {
                const presetType =
                  "propertyType" in option ? option.propertyType : undefined;
                const active =
                  listingType === option.listingType &&
                  (!presetType || propertyType === presetType);
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() =>
                      applyDealOption(option.listingType, presetType, true)
                    }
                    className={cn(
                      "pressable rounded-xl px-3 py-4 text-sm font-bold",
                      active
                        ? "bg-gold text-navy shadow-glow-gold"
                        : "bg-surface text-navy/75 ring-1 ring-navy/10"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setMoreDealsOpen((v) => !v)}
              className="text-xs font-bold text-gold-dark"
            >
              {moreDealsOpen ? "Fewer types" : "More types (lease, shortlet)"}
            </button>
            {moreDealsOpen ? (
              <div className="flex flex-wrap gap-2">
                {MORE_DEAL_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => applyDealOption(option.listingType, undefined, true)}
                    className={cn(
                      "pressable rounded-full px-4 py-2 text-xs font-bold",
                      listingType === option.listingType
                        ? "bg-gold text-navy shadow-glow-gold"
                        : "bg-surface text-navy/70 ring-1 ring-navy/10"
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}
          </section>
        )}

        {showStep(2) && (
          <section className={cn("space-y-4", isEdit && "rounded-2xl border border-navy/8 bg-elevated p-4")}>
            {editSectionHeading(2)}
            {!isEdit ? (
              <p className="text-xs text-muted">
                {listingStepSubheading(listingType, propertyType)}
              </p>
            ) : null}
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={titlePlaceholder(listingType, propertyType)}
              required
            />
            {!isEdit ? (
              <ListingWritingAssist
                field="title"
                value={title}
                onChange={setTitle}
                context={writingContext}
              />
            ) : null}
            {titleHint ? <p className="text-xs text-muted">{titleHint}</p> : null}
            {!land ? (
              <ListingPropertyTypePicker
                listingType={listingType}
                value={propertyType}
                onChange={setPropertyType}
              />
            ) : (
              <p className="text-xs text-muted">Land listing — add plot details below if helpful.</p>
            )}
            <NairaInput
              label={priceCopy.label}
              value={price}
              onChange={setPrice}
              required
              placeholder={priceCopy.placeholder}
            />
            {parseNairaAmount(price) ? (
              <ListingInlineFees
                listingType={listingType}
                values={feeValues}
                modes={feeModes}
                onValueChange={(k, v) => setFeeValues((prev) => ({ ...prev, [k]: v }))}
                onModeChange={(k, mode) =>
                  setFeeModes((prev) => ({ ...prev, [k]: mode }))
                }
              />
            ) : null}
            {showRooms ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>Beds</FieldLabel>
                  <Input
                    value={bedrooms}
                    onChange={(e) =>
                      setBedrooms(e.target.value.replace(/\D/g, "").slice(0, 2))
                    }
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <FieldLabel>Baths/Toilet</FieldLabel>
                  <Input
                    value={bathrooms || toilets}
                    onChange={(e) => {
                      const next = e.target.value.replace(/\D/g, "").slice(0, 2);
                      setBathrooms(next);
                      setToilets(next);
                    }}
                    inputMode="numeric"
                  />
                </div>
              </div>
            ) : null}
            <div>
              <FieldLabel>{paymentPeriodLabel(listingType)}</FieldLabel>
              <Select
                value={paymentPeriod}
                onChange={(e) => setPaymentPeriod(e.target.value)}
              >
                {paymentPeriodOptions.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </div>
            {listingFormAd ? (
              <div className="pt-1">
                <AdBanner
                  ad={listingFormAd}
                  placementKey="agent_listing_form"
                  className="rounded-xl"
                />
              </div>
            ) : null}
          </section>
        )}

        {showStep(3) && (
          <section className={cn(isEdit && "rounded-2xl border border-navy/8 bg-elevated p-4")}>
            {editSectionHeading(3)}
            <ListingLocationSearch
              state={state}
              city={city}
              area={area}
              onStateChange={setState}
              onCityChange={setCity}
              onAreaChange={setArea}
              initialLandmark={initial?.landmark}
              initialAddressHint={initial?.address_hint}
              searchPlaceholder={locationHints.searchPlaceholder}
              landmarkPlaceholder={locationHints.landmarkPlaceholder}
              addressHintPlaceholder={locationHints.addressHintPlaceholder}
              hint={locationHints.hint}
            />
          </section>
        )}

        {showStep(4) && (
          <section className={cn("space-y-4", isEdit && "rounded-2xl border border-navy/8 bg-elevated p-4")}>
            {editSectionHeading(4)}
            <ListingPhotoManager
              ref={photoManagerRef}
              items={mediaItems}
              onChange={setMediaItems}
              photoSchema={resolvePropertyPhotoSchema({
                propertyType,
                listingType,
              })}
              listingType={listingType}
              propertyType={propertyType}
            />

            {!commercial ? (
              <details className="rounded-xl border border-navy/10 bg-surface/40">
                <summary className="cursor-pointer px-3 py-3 text-xs font-bold text-navy">
                  {amenitiesSectionLabel(listingType, propertyType)}
                </summary>
                <div className="border-t border-navy/8 px-3 pb-3 pt-2">
                  <ListingAmenitiesPicker
                    listingType={listingType}
                    propertyType={propertyType}
                    selected={amenities}
                    onChange={setAmenities}
                  />
                </div>
              </details>
            ) : null}

            <details className="rounded-xl border border-navy/10 bg-surface/40">
              <summary className="cursor-pointer px-3 py-3 text-xs font-bold text-navy">
                {valueDriversSectionTitle(listingType, propertyType)}
              </summary>
              <div className="border-t border-navy/8 px-3 pb-3 pt-2">
                <ValueDriverPicker
                  selected={valueDriverKeys}
                  onChange={setValueDriverKeys}
                  disabled={loading}
                  categories={valueDriverCategories}
                />
              </div>
            </details>

            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={descriptionPlaceholder(listingType, propertyType)}
              rows={3}
            />
            {!isEdit ? (
              <ListingWritingAssist
                field="description"
                value={description}
                onChange={setDescription}
                context={writingContext}
              />
            ) : null}
            <Input
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Video link (optional)"
            />

            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
              <label htmlFor="listing-hp">Website</label>
              <input
                id="listing-hp"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

          </section>
        )}

        {error ? (
          <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}

        <div className="listing-form-action-bar fixed inset-x-0 z-40 border-t border-navy/10 bg-white/98 px-3 py-3 shadow-[0_-8px_24px_rgb(2_20_51_/10%)] backdrop-blur-md lg:z-30">
          <div className="mx-auto flex max-w-2xl gap-2">
            {isEdit ? (
              <Button type="submit" fullWidth size="lg" disabled={loading}>
                {loading ? submitMessage : "Save changes"}
              </Button>
            ) : (
              <>
                {step > 1 ? (
                  <Button type="button" variant="ghost" onClick={goBack} className="shrink-0">
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Back
                  </Button>
                ) : (
                  <div className="w-20 shrink-0" />
                )}
                {step < 4 ? (
                  <Button type="button" fullWidth onClick={goNext}>
                    Continue
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="submit" fullWidth size="lg" disabled={loading}>
                    {loading ? submitMessage : "Submit listing"}
                  </Button>
                )}
              </>
            )}
          </div>
          {!isEdit && step === 4 ? (
            <p className="mt-2 text-center text-[10px] text-muted">
              Submitted listings are reviewed before going live.
            </p>
          ) : null}
        </div>
      </form>
    </>
  );
}
