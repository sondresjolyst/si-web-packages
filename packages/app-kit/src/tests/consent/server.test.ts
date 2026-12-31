// @vitest-environment node
import { describe, expect, it } from "vitest";
import { clearGoogleAnalyticsCookies, clearPixelCookies, clearTikTokPixelCookies, getConsent, trackGoogleAnalytics, trackPixel } from "../../consent";

describe("consent on the server", () => {
  it("never consents and never reads storage", () => {
    expect(typeof window).toBe("undefined");
    expect(getConsent()).toEqual({ ready: false, record: null, marketing: false, reopened: false });
  });

  it("tracks nothing", () => {
    expect(trackPixel("PageView")).toBe(false);
    expect(trackGoogleAnalytics("purchase", { value: 1 })).toBe(false);
  });

  it("clears no cookies and does not throw", () => {
    expect(() => {
      clearPixelCookies();
      clearTikTokPixelCookies();
      clearGoogleAnalyticsCookies();
    }).not.toThrow();
  });
});
