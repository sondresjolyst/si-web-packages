"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { getConsent, recheckConsent } from "./consentStore";
import { isValidTikTokPixelId, startTikTokPixel, stopTikTokPixel, tikTokPageRules } from "./tiktok";
import { useConsent } from "./useConsent";

/** Props for `TikTokPixel`. */
export interface TikTokPixelProps {
  /** The TikTok Pixel ID, 10 to 32 capital letters and digits. Anything else, or none, keeps the pixel off. */
  pixelId: string | null | undefined;
  /** The same `noticeVersion` as `ConsentBanner` gets. A choice made for another one counts as no consent. */
  noticeVersion?: string | undefined;
  /** The same `maxAgeDays` as `ConsentBanner` gets. An older choice counts as no consent. */
  maxAgeDays?: number | undefined;
}

/**
 * Loads the TikTok Pixel once the visitor accepts marketing, and sends a page view for the page where
 * it starts and for each later change of the URL, its query or hash included, while it is mounted.
 * Before consent, nothing from TikTok is loaded. On withdrawal it removes the pixel's cookies and
 * revokes consent in the pixel. TikTok's script then sends one notice of the revoke, and nothing
 * more. When the last TikTokPixel goes away, it holds consent in the pixel and keeps the cookies.
 * TikTok counts a URL once until another URL has been counted, so coming back to the last counted URL
 * sends no page view. It renders nothing.
 */
export function TikTokPixel({ pixelId, noticeVersion, maxAgeDays }: TikTokPixelProps) {
  const consent = useConsent({ noticeVersion, maxAgeDays });
  const { ready, marketing } = consent;
  const pathname = usePathname();
  const id = isValidTikTokPixelId(pixelId) ? pixelId : null;
  const release = useRef<(() => void) | undefined>(undefined);

  // A choice can grow too old in an open tab. Each navigation checks it again.
  useEffect(() => {
    recheckConsent();
  }, [pathname]);

  useEffect(() => {
    if (!id) return;
    // Every mount withdraws, under the rules of the page's first start, whatever its own rules are.
    // getConsent reads storage itself, so a consenting visitor's cookies stay while the page hydrates.
    if (!getConsent(tikTokPageRules() ?? { noticeVersion, maxAgeDays }).marketing) stopTikTokPixel();
  }, [id, consent, noticeVersion, maxAgeDays]);

  // The start waits for the commit's layout effects, so the first page view has the URL a page
  // cleans in its own layout effect, whatever the order in the tree.
  useEffect(() => {
    if (!id || !ready || !marketing) return;
    // The first start's ID and rules hold for the page, so a mount that disagrees does not start. On
    // unmount, a cleared ID, or a change of rules, this mount lets go, so no event is sent for it.
    const stop = startTikTokPixel(id, { noticeVersion, maxAgeDays });
    release.current = stop;
    return () => {
      stop?.();
      if (release.current === stop) release.current = undefined;
    };
  }, [id, ready, marketing, noticeVersion, maxAgeDays]);

  // The release comes within the commit that leaves the route. Next.js changes the URL in that
  // commit, and a passive cleanup would run after the page view of a route without a TikTokPixel.
  useLayoutEffect(
    () => () => {
      release.current?.();
      release.current = undefined;
    },
    [id, ready, marketing, noticeVersion, maxAgeDays],
  );

  return null;
}
