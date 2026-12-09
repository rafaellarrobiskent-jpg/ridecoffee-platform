import { describe, expect, it } from "vitest";
import {
  isAllowedOrderTransition,
  sanitizeRedirectPath,
  slugify,
  validateUploadFile,
} from "@/lib/validators/common";

describe("Security & domain validators", () => {
  it("sanitizes post-auth redirect paths against open redirects", () => {
    expect(sanitizeRedirectPath("/orders/123?tab=status")).toBe("/orders/123?tab=status");
    expect(sanitizeRedirectPath("https://evil.example.com")).toBe("/");
    expect(sanitizeRedirectPath("//evil.example.com")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.example.com")).toBe("/");
    expect(sanitizeRedirectPath(null, "/profile")).toBe("/profile");
  });

  it("enforces allowed pickup order status transitions", () => {
    expect(isAllowedOrderTransition("pending", "accepted")).toBe(true);
    expect(isAllowedOrderTransition("pending", "completed")).toBe(false);
    expect(isAllowedOrderTransition("ready_for_pickup", "completed")).toBe(true);
    expect(isAllowedOrderTransition("cancelled", "accepted")).toBe(false);
    expect(isAllowedOrderTransition("completed", "cancelled")).toBe(false);
  });

  it("validates upload MIME types and file size limits", () => {
    expect(
      validateUploadFile({ type: "image/png", size: 1024 * 500 }, "image")
    ).toEqual({ ok: true });
    expect(
      validateUploadFile({ type: "image/svg+xml", size: 1024 }, "image").ok
    ).toBe(false);
    expect(
      validateUploadFile({ type: "image/jpeg", size: 6 * 1024 * 1024 }, "image").ok
    ).toBe(false);
    expect(
      validateUploadFile({ type: "application/pdf", size: 2 * 1024 * 1024 }, "document")
    ).toEqual({ ok: true });
  });

  it("slugifies coffee shop names cleanly", () => {
    expect(slugify("Roast & Ride Coffee — Cebu!")).toBe("roast-ride-coffee-cebu");
  });
});
