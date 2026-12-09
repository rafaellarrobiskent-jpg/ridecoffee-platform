import { ALLOWED_ORDER_TRANSITIONS, type OrderStatus } from "@/lib/types/domain";

/**
 * Ensures post-auth redirect destinations stay strictly internal to RideCoffee.
 * Blocks protocol-relative URLs (`//evil.com`), full external URLs, and invalid paths.
 */
export function sanitizeRedirectPath(
  nextPath: string | null | undefined,
  fallback = "/"
): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://ridecoffee.invalid");
    if (parsed.origin !== "https://ridecoffee.invalid") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function formatCurrencyCents(cents: number, currency = "PHP"): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeCents / 100);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function isAllowedOrderTransition(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  return ALLOWED_ORDER_TRANSITIONS[current].includes(next);
}

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_DOC_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadFile(
  file: { type: string; size: number; name?: string },
  mode: "image" | "document" = "image"
): { ok: true } | { ok: false; error: string } {
  const allowedTypes: readonly string[] =
    mode === "image" ? ALLOWED_IMAGE_MIME_TYPES : ALLOWED_DOC_MIME_TYPES;
  const maxBytes = mode === "image" ? MAX_IMAGE_BYTES : MAX_DOC_BYTES;

  if (!allowedTypes.includes(file.type)) {
    return {
      ok: false,
      error:
        mode === "image"
          ? "Please upload a JPEG, PNG, WebP, or AVIF image."
          : "Please upload a PDF, JPEG, PNG, or WebP document.",
    };
  }
  if (file.size <= 0 || file.size > maxBytes) {
    return {
      ok: false,
      error:
        mode === "image"
          ? "Image size must be 5 MB or smaller."
          : "Document size must be 10 MB or smaller.",
    };
  }
  return { ok: true };
}
