import { describe, expect, it } from "vitest";
import { getCanonicalSiteUrl } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/validators/common";

describe("Authentication redirect & canonical URL rules", () => {
  it("never falls back to git preview URLs when canonical URL is configured", () => {
    const prev = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://ridecoffee-web.vercel.app/";
    expect(getCanonicalSiteUrl("https://ridecoffee-git-feat-abc.vercel.app")).toBe(
      "https://ridecoffee-web.vercel.app"
    );
    process.env.NEXT_PUBLIC_SITE_URL = prev;
  });

  it("ignores preview git-branch origins when NEXT_PUBLIC_SITE_URL is unset", () => {
    const prevSite = process.env.NEXT_PUBLIC_SITE_URL;
    const prevProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;

    expect(getCanonicalSiteUrl("https://ridecoffee-git-dev-team.vercel.app")).toBe(
      "http://localhost:3000"
    );
    expect(getCanonicalSiteUrl("https://ridecoffee-app.vercel.app")).toBe(
      "https://ridecoffee-app.vercel.app"
    );

    if (prevSite !== undefined) process.env.NEXT_PUBLIC_SITE_URL = prevSite;
    if (prevProd !== undefined) process.env.VERCEL_PROJECT_PRODUCTION_URL = prevProd;
  });

  it("rejects external or malformed next redirects", () => {
    expect(sanitizeRedirectPath("/invite/abc123")).toBe("/invite/abc123");
    expect(sanitizeRedirectPath("/transfer/xyz789")).toBe("/transfer/xyz789");
    expect(sanitizeRedirectPath("http://attacker.test/phish", "/")).toBe("/");
    expect(sanitizeRedirectPath("javascript:alert(1)", "/")).toBe("/");
    expect(sanitizeRedirectPath("//attacker.test", "/orders")).toBe("/orders");
  });
});
