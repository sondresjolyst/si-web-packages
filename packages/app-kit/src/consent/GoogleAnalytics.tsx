"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { getConsent, recheckConsent } from "./consentStore";
import { googleAnalyticsPageRules, isValidGoogleAnalyticsId, startGoogleAnalytics, stopGoogleAnalytics } from "./gtag";
import { useConsent } from "./useConsent";

/** Props for `GoogleAnalytics`. */
export interface GoogleAnalyticsProps {
  /** The GA4 measurement ID, such as `G-ABC123DEF4`. Anything else, or none, keeps Google Analytics off. */
  measurementId: string | null | undefined;
  /** The same `noticeVersion` as `ConsentBanner` gets. A choice made for another one counts as no consent. */
  noticeVersion?: string | undefined;
  /** The same `maxAgeDays` as `ConsentBanner` gets. An older choice counts as no consent. */
  maxAgeDays?: number | undefined;
}

/**
 * Loads Google Analytics once the visitor accepts marketing, and sends a page view for the page where
 * it starts. Enhanced measurement counts later client navigations. Before consent, nothing from Google
 * is loaded. On withdrawal it turns on Google's disable flag, denies analytics_storage, and removes
 * the `_ga` cookies. When the last GoogleAnalytics goes away, it turns on the disable flag and keeps
 * the cookies. A later start turns the flag off and sends a page view for its page. It renders nothing.
 */
export function GoogleAnalytics({ measurementId, noticeVersion, maxAgeDays }: GoogleAnalyticsProps) {
  const consent = useConsent({ noticeVersion, maxAgeDays });
  const { ready, marketing } = consent;
  const pathname = usePathname();
  const id = isValidGoogleAnalyticsId(measurementId) ? measurementId : null;

  // A choice can grow too old in an open tab. Each navigation checks it again.
  useEffect(() => {
    recheckConsent();
  }, [pathname]);

  useEffect(() => {
    if (!id) return;
    // Every mount withdraws, under the rules of the page's first start, whatever its own rules are.
    // getConsent reads storage itself, so a consenting visitor's cookies stay while the page hydrates.
    if (!getConsent(googleAnalyticsPageRules() ?? { noticeVersion, maxAgeDays }).marketing) stopGoogleAnalytics();
  }, [id, consent, noticeVersion, maxAgeDays]);

  useEffect(() => {
    if (!id || !ready || !marketing) return;
    // The first start's ID and rules hold for the page, so a mount that disagrees does not start. On
    // unmount, a cleared ID, or a change of rules, this mount lets go, so no event is sent for it.
    return startGoogleAnalytics(id, { noticeVersion, maxAgeDays });
  }, [id, ready, marketing, noticeVersion, maxAgeDays]);

  return null;
}
