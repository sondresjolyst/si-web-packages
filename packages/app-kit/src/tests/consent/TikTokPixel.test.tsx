import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import userEvent from "@testing-library/user-event";
import { Activity, startTransition, StrictMode, Suspense, use, useInsertionEffect, useLayoutEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ConsentBanner,
  ConsentSettingsLink,
  identifyTikTok,
  isValidTikTokPixelId,
  setConsent,
  TIKTOK_PIXEL_SCRIPT_SRC,
  TikTokPixel,
  trackTikTok,
} from "../../consent";
import { CONSENT_STORAGE_KEY, getConsent } from "../../consent";
import { resetConsentStore } from "../../consent/consentStore";
import { clearTikTokPixelCookies, startTikTokPixel, stopTikTokPixel } from "../../consent/tiktok";
import { navigation } from "../../testing";

vi.mock("next/navigation", async () => (await import("../../testing")).nextNavigationMock());

const CID = "6f1c1f9e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
const RECENT = new Date().toISOString();
const ID = "C4ABCDEFGH1234567890";
type Ttq = unknown[][] & Record<string, unknown> & { _i?: Record<string, unknown[] & { _u?: string }>; _o?: Record<string, unknown> };
const ttWindow = () => window as Window & { ttq?: Ttq; TiktokAnalyticsObject?: string };
const scripts = () => document.querySelectorAll(`script[src^="${TIKTOK_PIXEL_SCRIPT_SRC}"]`);
const calls = (): unknown[][] => [...(ttWindow().ttq ?? [])];
const pages = () => calls().filter(c => c[0] === "page");
const consentCalls = () => calls().filter(c => /Consent$/.test(String(c[0]))).map(c => c[0]);
const COOKIES = ["_ttp", "_tt_enable_cookie", "ttclid", "ttcsid", "ttcsid_ABC", "own"];
const TIKTOK_COOKIES = /_ttp|_tt_enable_cookie|ttclid|ttcsid/;

function App({ pixelId = ID, noticeVersion, maxAgeDays }: { pixelId?: string | null | undefined; noticeVersion?: string; maxAgeDays?: number }) {
  return (
    <>
      <TikTokPixel pixelId={pixelId} noticeVersion={noticeVersion} maxAgeDays={maxAgeDays} />
      <ConsentBanner enabled cookiesHref="/cookies" noticeVersion={noticeVersion} maxAgeDays={maxAgeDays} />
      <ConsentSettingsLink />
    </>
  );
}

function setTikTokCookies() {
  document.cookie = "_ttp=abc; path=/";
  document.cookie = "_tt_enable_cookie=1; path=/";
  document.cookie = "ttclid=def; path=/";
  document.cookie = "ttcsid=1; path=/";
  document.cookie = "ttcsid_ABC=2; path=/";
  document.cookie = "own=1; path=/";
}

function navigate(path: string) {
  window.history.pushState(null, "", path);
  navigation.pathname = new URL(path, window.location.href).pathname;
}

/** Lets the page view of a URL change go out, as it waits for a timer. */
const settle = () => act(async () => new Promise(resolve => setTimeout(resolve, 0)));

/**
 * Stands in for events.js once it has loaded. As TikTok's script does, a hold queues events, a grant
 * sends the queue, a revoke drops it, and a URL change is a page view unless the pixel was loaded with
 * `historyObserver: false`. Returns the paths of the page views sent to TikTok.
 */
function loadFakeSdk(): string[] {
  const ttq = ttWindow().ttq!;
  const sent: string[] = [];
  const queue: string[] = [];
  let mode = "unknown";
  const report = () => {
    if (mode === "hold") queue.push(window.location.pathname);
    else if (mode !== "revoke") sent.push(window.location.pathname);
  };
  const run = (method: unknown) => {
    if (method === "holdConsent") mode = "hold";
    if (method === "revokeConsent") {
      mode = "revoke";
      queue.length = 0;
    }
    if (method === "grantConsent") {
      mode = "grant";
      sent.push(...queue.splice(0));
    }
    if (method === "page") report();
  };
  for (const [method] of calls()) run(method);
  for (const method of ["holdConsent", "revokeConsent", "grantConsent", "page"]) ttq[method] = () => run(method);
  const pushState = window.history.pushState.bind(window.history);
  vi.spyOn(window.history, "pushState").mockImplementation((...args) => {
    pushState(...args);
    if ((ttq._o?.[ID] as { historyObserver?: boolean } | undefined)?.historyObserver !== false) report();
  });
  return sent;
}

beforeEach(() => {
  window.localStorage.clear();
  resetConsentStore();
  delete ttWindow().ttq;
  delete ttWindow().TiktokAnalyticsObject;
  for (const script of document.querySelectorAll("script")) script.remove();
  window.history.replaceState(null, "", "/");
  navigation.pathname = "/";
  for (const name of COOKIES) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("TikTokPixel", () => {
  it("loads nothing from TikTok before consent", () => {
    render(<App />);
    expect(scripts()).toHaveLength(0);
    expect(ttWindow().ttq).toBeUndefined();
  });

  it("loads nothing after a rejection", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(scripts()).toHaveLength(0);
    expect(ttWindow().ttq).toBeUndefined();
  });

  it("holds consent before load, then grants and sends one page view after accept", async () => {
    let atLoad: unknown[][] | undefined;
    const createElement = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag: string, options?: ElementCreationOptions) => {
      if (tag === "script") atLoad ??= calls();
      return createElement(tag, options);
    });
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));

    expect(atLoad).toEqual([["holdConsent"]]);
    expect(scripts()).toHaveLength(1);
    const script = scripts()[0] as HTMLScriptElement;
    expect(script.async).toBe(true);
    expect(script.src).toBe(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${ID}&lib=ttq`);
    expect(calls()).toEqual([["holdConsent"], ["grantConsent"], ["page"]]);
    expect(ttWindow().TiktokAnalyticsObject).toBe("ttq");
    expect(ttWindow().ttq!._i![ID]!._u).toBe(TIKTOK_PIXEL_SCRIPT_SRC);
    expect(ttWindow().ttq!._o![ID]).toEqual({ historyObserver: false });
    expect(ttWindow().ttq!.methods).toEqual(expect.arrayContaining(["holdConsent", "revokeConsent", "grantConsent"]));
  });

  it("adds the script before the page's first script, as the base code does", () => {
    const first = document.createElement("script");
    document.body.appendChild(first);
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    expect(scripts()[0]!.nextSibling).toBe(first);
  });

  it("starts at once for a visitor who accepted before, with one load and one page view under StrictMode", () => {
    setConsent({ marketing: true });
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    expect(scripts()).toHaveLength(1);
    expect(calls().filter(c => c[0] === "holdConsent")).toHaveLength(1);
    expect(pages()).toHaveLength(1);
  });

  it("sends one page view per URL change, query and hash included, also with two mounts", async () => {
    setConsent({ marketing: true });
    const Two = () => (
      <>
        <App />
        <TikTokPixel pixelId={ID} />
      </>
    );
    const { rerender } = render(<Two />);
    navigate("/products");
    rerender(<Two />);
    await settle();
    navigate("/products?page=2");
    await settle();
    // Next.js replaces the entry with its own state after each navigation, on the same URL.
    window.history.replaceState({ __NA: true }, "", "/products?page=2");
    await settle();
    History.prototype.pushState.call(window.history, null, "", "/products?page=2#reviews");
    act(() => window.dispatchEvent(new PopStateEvent("popstate")));
    await settle();
    expect(pages()).toHaveLength(4);
    expect(scripts()).toHaveLength(1);
  });

  it("never sends page views from while no TikTokPixel was mounted, after a remount", async () => {
    setConsent({ marketing: true });
    const Page = ({ pixel }: { pixel: boolean }) => (pixel ? <TikTokPixel pixelId={ID} /> : null);
    const { rerender } = render(<Page pixel />);
    const sent = loadFakeSdk();
    navigate("/products");
    rerender(<Page pixel />);
    await settle();

    rerender(<Page pixel={false} />);
    await act(async () => {});
    navigate("/no-pixel");
    rerender(<Page pixel={false} />);
    await settle();

    navigate("/back");
    rerender(<Page pixel />);
    await settle();
    expect(sent).toEqual(["/", "/products", "/back"]);
  });

  it("sends one page view, for the cleaned URL, when a page after it cleans the URL in a layout effect", async () => {
    const hrefs: string[] = [];
    const ttq = [] as unknown as Ttq;
    ttq.page = () => hrefs.push(window.location.href);
    ttWindow().ttq = ttq;
    const CleanAddress = () => {
      useLayoutEffect(() => {
        window.history.replaceState(null, "", "/order");
      }, []);
      return null;
    };
    window.history.replaceState(null, "", "/order?token=secret");
    navigation.pathname = "/order";
    setConsent({ marketing: true });
    render(
      <>
        <TikTokPixel pixelId={ID} />
        <CleanAddress />
      </>,
    );
    await settle();
    expect(hrefs).toEqual([`${window.location.origin}/order`]);
  });

  it("sends no page view for a route without a TikTokPixel that a Link opens", async () => {
    // Next.js pushes the new URL in an insertion effect while it commits the route, before React
    // runs the passive effects of a transition, which wait until the browser has painted.
    const error = vi.spyOn(console, "error");
    const Route = ({ path }: { path: string }) => {
      useInsertionEffect(() => {
        if (window.location.pathname !== path) window.history.pushState({ __NA: true }, "", path);
      }, [path]);
      return path === "/a" ? <TikTokPixel pixelId={ID} /> : null;
    };
    window.history.replaceState(null, "", "/a");
    navigation.pathname = "/a";
    setConsent({ marketing: true });
    const { rerender } = render(<Route path="/a" />);
    expect(pages()).toHaveLength(1);

    navigation.pathname = "/x";
    act(() => startTransition(() => rerender(<Route path="/x" />)));
    expect(window.location.pathname).toBe("/x");
    await settle();
    expect(pages()).toHaveLength(1);
    expect(error).not.toHaveBeenCalled();
  });

  it("counts a Link navigation once for a TikTokPixel that stays, with no React error", async () => {
    const error = vi.spyOn(console, "error");
    const Layout = ({ path }: { path: string }) => {
      useInsertionEffect(() => {
        if (window.location.pathname !== path) window.history.pushState({ __NA: true }, "", path);
      }, [path]);
      return <TikTokPixel pixelId={ID} />;
    };
    window.history.replaceState(null, "", "/a");
    navigation.pathname = "/a";
    setConsent({ marketing: true });
    const { rerender } = render(<Layout path="/a" />);
    await settle();
    navigation.pathname = "/b";
    act(() => startTransition(() => rerender(<Layout path="/b" />)));
    await settle();
    expect(pages()).toHaveLength(2);
    expect(error).not.toHaveBeenCalled();
  });

  it("keeps counting navigations after a Suspense boundary hides and shows it again", async () => {
    setConsent({ marketing: true });
    let resolve!: () => void;
    const loading = new Promise<void>(done => (resolve = done));
    const Content = ({ wait }: { wait: boolean }) => {
      if (wait) use(loading);
      return null;
    };
    const Tree = ({ wait }: { wait: boolean }) => (
      <Suspense fallback={null}>
        <TikTokPixel pixelId={ID} />
        <Content wait={wait} />
      </Suspense>
    );
    const { rerender } = render(<Tree wait={false} />);
    await settle();
    act(() => rerender(<Tree wait />));
    await settle();
    await act(async () => {
      resolve();
      await loading;
    });
    rerender(<Tree wait={false} />);
    await settle();
    expect(trackTikTok("Lead")).toBe(true);
    navigate("/products");
    await settle();
    expect(pages()).toHaveLength(2);
  });

  it("lets go while an Activity hides it, and counts the new URL when it shows again", async () => {
    setConsent({ marketing: true });
    const Tree = ({ mode }: { mode: "visible" | "hidden" }) => (
      <Activity mode={mode}>
        <TikTokPixel pixelId={ID} />
      </Activity>
    );
    const { rerender } = render(<Tree mode="visible" />);
    await settle();
    act(() => rerender(<Tree mode="hidden" />));
    await settle();
    expect(trackTikTok("Lead")).toBe(false);
    navigate("/products");
    await settle();
    expect(pages()).toHaveLength(1);

    act(() => rerender(<Tree mode="visible" />));
    await settle();
    expect(trackTikTok("Lead")).toBe(true);
    expect(pages()).toHaveLength(2);
  });

  it("counts each URL once with two TikTokPixels under StrictMode, and stops when both are gone", async () => {
    setConsent({ marketing: true });
    const Tree = ({ a, b }: { a: boolean; b: boolean }) => (
      <StrictMode>
        {a && <TikTokPixel pixelId={ID} />}
        {b && <TikTokPixel pixelId={ID} />}
      </StrictMode>
    );
    const { rerender, unmount } = render(<Tree a b />);
    await settle();
    expect(pages()).toHaveLength(1);
    navigate("/products");
    await settle();
    expect(pages()).toHaveLength(2);
    act(() => rerender(<Tree a={false} b />));
    await settle();
    navigate("/checkout");
    await settle();
    expect(pages()).toHaveLength(3);
    unmount();
    await settle();
    expect(trackTikTok("Lead")).toBe(false);
    navigate("/done");
    await settle();
    expect(pages()).toHaveLength(3);
  });

  it("revokes on withdrawal, sends nothing more, and clears TikTok's cookies", async () => {
    setConsent({ marketing: true });
    const { rerender } = render(<App />);
    setTikTokCookies();

    await userEvent.click(screen.getByRole("button", { name: "Cookie settings" }));
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(calls().at(-1)).toEqual(["revokeConsent"]);
    expect(document.cookie).not.toMatch(TIKTOK_COOKIES);
    expect(document.cookie).toContain("own=1");

    const before = calls().length;
    expect(trackTikTok("Purchase", { value: 1, currency: "NOK" }, { eventId: "A1" })).toBe(false);
    expect(identifyTikTok({ email: "a@b.no" })).toBe(false);
    navigation.pathname = "/after";
    rerender(<App />);
    expect(calls()).toHaveLength(before);
  });

  it("removes the cookies on the host and each parent domain, ttcsid_ ones included", () => {
    document.cookie = "ttcsid_ABC=2; path=/";
    const writes: string[] = [];
    vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(value => {
      writes.push(value);
    });
    clearTikTokPixelCookies("www.example.co.uk");
    const expired = "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    expect(writes).toEqual(
      ["_ttp", "_tt_enable_cookie", "ttclid", "ttcsid", "ttcsid_ABC"].flatMap(name => [
        `${name}${expired}`,
        `${name}${expired}; domain=.www.example.co.uk`,
        `${name}${expired}; domain=.example.co.uk`,
        `${name}${expired}; domain=.co.uk`,
      ]),
    );
  });

  it.each([
    ["localhost", [""]],
    ["127.0.0.1", ["", "; domain=.127.0.0.1", "; domain=.0.0.1", "; domain=.0.1"]],
  ])("removes the cookies on %s", (host, domains) => {
    const writes: string[] = [];
    vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(value => {
      writes.push(value);
    });
    clearTikTokPixelCookies(host);
    const expired = "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    expect(writes).toEqual(["_ttp", "_tt_enable_cookie", "ttclid", "ttcsid"].flatMap(name => domains.map(d => `${name}${expired}${d}`)));
  });

  it("clears _tt_enable_cookie on withdrawal", () => {
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    document.cookie = "_tt_enable_cookie=1; path=/";
    act(() => setConsent({ marketing: false }));
    expect(document.cookie).not.toContain("_tt_enable_cookie");
  });

  it("removes old TikTok cookies without consent, even when the pixel never loaded", () => {
    setTikTokCookies();
    setConsent({ marketing: false });
    render(<TikTokPixel pixelId={ID} />);
    expect(document.cookie).not.toMatch(TIKTOK_COOKIES);
    expect(document.cookie).toContain("own=1");
    expect(ttWindow().ttq).toBeUndefined();
    expect(scripts()).toHaveLength(0);
  });

  it("grants again on a new accept without a second script or load, and counts a page it has not counted", () => {
    setConsent({ marketing: true });
    const { rerender } = render(<App />);
    act(() => setConsent({ marketing: false }));
    act(() => setConsent({ marketing: true }));

    expect(scripts()).toHaveLength(1);
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "revokeConsent", "grantConsent"]);
    expect(pages()).toHaveLength(1);

    act(() => setConsent({ marketing: false }));
    navigate("/products");
    rerender(<App />);
    act(() => setConsent({ marketing: true }));
    expect(pages()).toHaveLength(2);
  });

  it("revokes once, however often a withdrawn page rechecks", () => {
    setConsent({ marketing: true });
    render(<App />);
    act(() => setConsent({ marketing: false }));
    act(() => window.dispatchEvent(new Event("focus")));
    act(() => window.dispatchEvent(new Event("focus")));
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "revokeConsent"]);
  });

  it("stops when another tab chooses under another notice version", async () => {
    render(<App noticeVersion="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(trackTikTok("Lead")).toBe(true);

    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ consentId: CID, marketing: true, version: 1, decidedAt: RECENT, noticeVersion: "n2" }),
    );
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_STORAGE_KEY })));
    expect(calls().at(-1)).toEqual(["revokeConsent"]);
    expect(trackTikTok("Lead")).toBe(false);
  });

  it("counts StrictMode's double effects as one mount", async () => {
    setConsent({ marketing: true });
    const { unmount } = render(
      <StrictMode>
        <TikTokPixel pixelId={ID} />
      </StrictMode>,
    );
    await act(async () => {});
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "grantConsent"]);
    expect(pages()).toHaveLength(1);
    expect(trackTikTok("Lead")).toBe(true);
    unmount();
    expect(trackTikTok("Lead")).toBe(false);
  });

  it("holds, not revokes, keeping the cookies, once the last TikTokPixel goes away, and resumes on the same URL with no second page view", async () => {
    setConsent({ marketing: true });
    document.cookie = "_ttp=abc; path=/";
    const { unmount } = render(<TikTokPixel pixelId={ID} />);
    unmount();
    await act(async () => {});
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent"]);
    expect(document.cookie).toContain("_ttp=abc");

    render(<TikTokPixel pixelId={ID} />);
    expect(calls().at(-1)).toEqual(["grantConsent"]);
    expect(pages()).toHaveLength(1);
    expect(trackTikTok("Lead")).toBe(true);
  });

  it("revokes a held pixel on a withdrawal with nothing mounted, and grants only on a new start", async () => {
    setConsent({ marketing: true });
    const { unmount } = render(<TikTokPixel pixelId={ID} />);
    unmount();
    await act(async () => {});
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent"]);
    setTikTokCookies();

    act(() => setConsent({ marketing: false }));
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent", "revokeConsent"]);
    expect(document.cookie).not.toMatch(TIKTOK_COOKIES);
    expect(document.cookie).toContain("own=1");

    act(() => setConsent({ marketing: true }));
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent", "revokeConsent"]);

    render(<TikTokPixel pixelId={ID} />);
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent", "revokeConsent", "grantConsent"]);
  });

  it("revokes a held pixel when the choice expires with nothing mounted and is rechecked", async () => {
    const start = new Date("2026-10-24T12:00:00Z");
    vi.useFakeTimers({ now: start, toFake: ["Date"] });
    try {
      setConsent({ marketing: true });
      const { unmount } = render(<TikTokPixel pixelId={ID} maxAgeDays={1} />);
      unmount();
      await act(async () => {});
      expect(calls().at(-1)).toEqual(["holdConsent"]);

      vi.setSystemTime(new Date(start.getTime() + 2 * 24 * 60 * 60 * 1000));
      act(() => window.dispatchEvent(new Event("focus")));
      expect(calls().at(-1)).toEqual(["revokeConsent"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("drops the held queue when the choice expired unnoticed and was made again before a new mount", async () => {
    const start = new Date("2026-10-24T12:00:00Z");
    vi.useFakeTimers({ now: start, toFake: ["Date"] });
    try {
      setConsent({ marketing: true });
      const { unmount } = render(<TikTokPixel pixelId={ID} maxAgeDays={1} />);
      unmount();
      await act(async () => {});
      vi.setSystemTime(new Date(start.getTime() + 2 * 24 * 60 * 60 * 1000));
      act(() => setConsent({ marketing: true }));
      expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent"]);

      render(<TikTokPixel pixelId={ID} maxAgeDays={1} />);
      expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent", "revokeConsent", "grantConsent"]);
      expect(calls().slice(-2)).toEqual([["revokeConsent"], ["grantConsent"]]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the held queue, with no revoke, for a remount under the same choice", async () => {
    setConsent({ marketing: true });
    const { unmount } = render(<TikTokPixel pixelId={ID} />);
    unmount();
    await act(async () => {});
    render(<TikTokPixel pixelId={ID} />);
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent", "grantConsent"]);
    expect(pages()).toHaveLength(1);
  });

  it("revokes on a withdrawal after the last TikTokPixel has gone away", async () => {
    setConsent({ marketing: true });
    const { unmount } = render(<App />);
    unmount();
    await act(async () => {});
    act(() => setConsent({ marketing: false }));
    render(<App />);
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "holdConsent", "revokeConsent"]);
  });

  it("does not let a release from before a stop let go of a later start", () => {
    setConsent({ marketing: true });
    const old = startTikTokPixel(ID)!;
    stopTikTokPixel();
    startTikTokPixel(ID);
    old();
    expect(trackTikTok("Lead")).toBe(true);
  });

  it("does not revoke twice after a stop", async () => {
    setConsent({ marketing: true });
    const release = startTikTokPixel(ID)!;
    stopTikTokPixel();
    release();
    await act(async () => {});
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent", "revokeConsent"]);
  });

  it("sends nothing after stopTikTokPixel while consent still holds", () => {
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    act(() => stopTikTokPixel());
    expect(trackTikTok("Lead")).toBe(false);
    expect(getConsent().marketing).toBe(true);
  });

  it("keeps the first pixel ID for the page and warns about another in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setConsent({ marketing: true });
    const { rerender } = render(<TikTokPixel pixelId={ID} />);
    rerender(<TikTokPixel pixelId="D5ZYXWVUTS0987654321" />);

    expect(scripts()).toHaveLength(1);
    expect(Object.keys(ttWindow().ttq!._i!)).toEqual([ID]);
    expect(consentCalls()).toEqual(["holdConsent", "grantConsent"]);
    expect(pages()).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("D5ZYXWVUTS0987654321");
  });

  it("refuses a direct start with other rules, and warns nothing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setConsent({ marketing: true });
    expect(startTikTokPixel(ID)).toBeTypeOf("function");
    expect(startTikTokPixel(ID, { maxAgeDays: 30 })).toBeUndefined();
    expect(startTikTokPixel(ID, { maxAgeDays: 365 })).toBeTypeOf("function");
    expect(warn).not.toHaveBeenCalled();
  });

  it("starts when another tab records consent", () => {
    render(<App />);
    expect(scripts()).toHaveLength(0);
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ consentId: CID, marketing: true, version: 1, decidedAt: RECENT }));
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_STORAGE_KEY })));
    expect(scripts()).toHaveLength(1);
    expect(pages()).toHaveLength(1);
  });

  it("keeps a consenting visitor's cookies while the page hydrates", async () => {
    setConsent({ marketing: true });
    document.cookie = "_ttp=abc; path=/";
    const container = document.createElement("div");
    container.innerHTML = renderToString(<TikTokPixel pixelId={ID} />);
    document.body.appendChild(container);
    await act(async () => {
      hydrateRoot(container, <TikTokPixel pixelId={ID} />);
    });
    expect(document.cookie).toContain("_ttp=abc");
    expect(scripts()).toHaveLength(1);
    container.remove();
  });

  it.each([["abc"], ["c4abcdefgh1234567890"], ["C4ABCDEFG"], ["C".repeat(33)], [" C4ABCDEFGH12"], [""], [null], [undefined]])(
    "renders nothing for the pixel ID %j",
    id => {
      setConsent({ marketing: true });
      const { container } = render(<TikTokPixel pixelId={id} />);
      expect(container).toBeEmptyDOMElement();
      expect(scripts()).toHaveLength(0);
      expect(ttWindow().ttq).toBeUndefined();
    },
  );

  it("renders nothing on the server", () => {
    expect(renderToString(<TikTokPixel pixelId={ID} />)).toBe("");
  });
});

describe("an existing window.ttq", () => {
  /** TikTok's base code as a site pastes it, without the consent mode methods unless asked for. */
  function officialStub(consentMethods: boolean) {
    const ttq = [] as unknown as Ttq & { methods: string[]; setAndDefer: (t: Ttq, e: string) => void };
    ttWindow().TiktokAnalyticsObject = "ttq";
    ttWindow().ttq = ttq;
    ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
    if (consentMethods) ttq.methods.push("holdConsent", "revokeConsent", "grantConsent");
    ttq.setAndDefer = (t, e) => {
      t[e] = (...args: unknown[]) => {
        t.push([e, ...args]);
      };
    };
    for (const method of ttq.methods) ttq.setAndDefer(ttq, method);
    return ttq;
  }

  it("keeps the official stub, and loads the pixel once", () => {
    const ttq = officialStub(true);
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    expect(ttWindow().ttq).toBe(ttq);
    expect(scripts()).toHaveLength(1);
    expect(calls()).toEqual([["holdConsent"], ["grantConsent"], ["page"]]);
  });

  it("adds the consent methods to a stub without them", () => {
    const ttq = officialStub(false);
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    expect(ttWindow().ttq).toBe(ttq);
    expect(ttq.methods).toEqual(expect.arrayContaining(["holdConsent", "revokeConsent", "grantConsent"]));
    expect(calls()).toEqual([["holdConsent"], ["grantConsent"], ["page"]]);
    act(() => setConsent({ marketing: false }));
    expect(calls().at(-1)).toEqual(["revokeConsent"]);
  });

  it("does not load again a pixel the page has already loaded, and leaves its navigations to TikTok", async () => {
    const ttq = officialStub(true) as Ttq & { _i?: Record<string, unknown> };
    ttq._i = { [ID]: [] };
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    expect(scripts()).toHaveLength(0);
    expect(calls()).toEqual([["holdConsent"], ["grantConsent"], ["page"]]);
    navigate("/products");
    await settle();
    expect(pages()).toHaveLength(1);
  });

  it("keeps counting navigations for a pixel app-kit loaded before the module ran again", async () => {
    const ttq = officialStub(true) as Ttq & { _i?: Record<string, unknown> };
    ttq._i = { [ID]: [] };
    ttq._o = { [ID]: { historyObserver: false } };
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    navigate("/products");
    await settle();
    expect(pages()).toHaveLength(2);
  });

  it("does nothing, with a warning in development, for a ttq that is not an array", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const other = { page: vi.fn(), track: vi.fn() };
    (window as unknown as { ttq: unknown }).ttq = other;
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    expect(warn).toHaveBeenCalled();
    expect(scripts()).toHaveLength(0);
    expect(ttWindow().ttq).toBe(other);
    expect(other.page).not.toHaveBeenCalled();
    expect(trackTikTok("Lead")).toBe(false);
    expect(other.track).not.toHaveBeenCalled();
  });
});

describe("isValidTikTokPixelId", () => {
  it("takes 10 to 32 capital letters and digits", () => {
    expect(isValidTikTokPixelId(ID)).toBe(true);
    expect(isValidTikTokPixelId("ABCDE12345")).toBe(true);
    expect(isValidTikTokPixelId("A".repeat(32))).toBe(true);
    expect(isValidTikTokPixelId("ABCDE1234")).toBe(false);
    expect(isValidTikTokPixelId("A".repeat(33))).toBe(false);
    expect(isValidTikTokPixelId("abcde12345")).toBe(false);
    expect(isValidTikTokPixelId(1234567890)).toBe(false);
  });
});

describe("trackTikTok", () => {
  it("sends nothing on the page before the pixel has loaded", () => {
    setConsent({ marketing: true });
    expect(trackTikTok("Purchase", { value: 1 }, { eventId: "A1" })).toBe(false);
    expect(ttWindow().ttq).toBeUndefined();
  });

  it("sends nothing without consent, even when ttq is there", () => {
    const track = vi.fn();
    ttWindow().ttq = Object.assign([], { track }) as unknown as Ttq;
    expect(trackTikTok("Purchase")).toBe(false);
    setConsent({ marketing: false });
    expect(trackTikTok("Purchase")).toBe(false);
    expect(track).not.toHaveBeenCalled();
  });

  it("sends nothing with no TikTokPixel holding the pixel, while consent holds", () => {
    setConsent({ marketing: true });
    const { unmount } = render(<TikTokPixel pixelId={ID} />);
    expect(trackTikTok("Lead")).toBe(true);
    unmount();
    const before = calls().length;
    expect(trackTikTok("Lead")).toBe(false);
    expect(calls()).toHaveLength(before);
  });

  it("puts the event ID in the third argument, where TikTok drops duplicates by it", () => {
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);
    const purchase = {
      contents: [{ content_id: "x", content_name: "X", quantity: 2, price: 250 }],
      content_type: "product",
      value: 500,
      currency: "NOK",
    };
    expect(trackTikTok("Purchase", purchase, { eventId: "ORDER-1" })).toBe(true);
    trackTikTok("ViewContent", { content_id: "x" });
    trackTikTok("Lead");
    trackTikTok("Lead", undefined, { eventId: "L1" });
    expect(calls().slice(-4)).toEqual([
      ["track", "Purchase", purchase, { event_id: "ORDER-1" }],
      ["track", "ViewContent", { content_id: "x" }],
      ["track", "Lead"],
      ["track", "Lead", {}, { event_id: "L1" }],
    ]);
  });
});

describe("identifyTikTok", () => {
  it("sends nothing without consent, before load, or with no holder", () => {
    expect(identifyTikTok({ email: "a@b.no" })).toBe(false);
    setConsent({ marketing: true });
    expect(identifyTikTok({ email: "a@b.no" })).toBe(false);
    const { unmount } = render(<TikTokPixel pixelId={ID} />);
    unmount();
    expect(identifyTikTok({ email: "a@b.no" })).toBe(false);
    expect(calls().filter(c => c[0] === "identify")).toHaveLength(0);

    const identify = vi.fn();
    delete ttWindow().ttq;
    ttWindow().ttq = Object.assign([], { identify }) as unknown as Ttq;
    setConsent({ marketing: false });
    expect(identifyTikTok({ email: "a@b.no" })).toBe(false);
    expect(identify).not.toHaveBeenCalled();
  });

  it("normalizes the email, keeps an E.164 phone, and sends empty strings for the rest, logging nothing", () => {
    const logs = [vi.spyOn(console, "log"), vi.spyOn(console, "info"), vi.spyOn(console, "warn"), vi.spyOn(console, "debug")];
    setConsent({ marketing: true });
    render(<TikTokPixel pixelId={ID} />);

    expect(identifyTikTok({ email: "  Ola.Nordmann@Example.NO ", phoneNumber: "+4712345678", externalId: "u-1" })).toBe(true);
    identifyTikTok({ phoneNumber: "12345678" });
    identifyTikTok({ phoneNumber: "+47 123 45 678" });
    identifyTikTok({ phoneNumber: "+1 (555) 123-4567" });
    identifyTikTok({ phoneNumber: "+47.123.45.678" });
    identifyTikTok({ phoneNumber: "0047 123 45 678" });
    identifyTikTok({ phoneNumber: "+47 123 45 678 ext 9" });
    identifyTikTok({});

    expect(calls().filter(c => c[0] === "identify")).toEqual([
      ["identify", { email: "ola.nordmann@example.no", phone_number: "+4712345678", external_id: "u-1" }],
      ["identify", { email: "", phone_number: "", external_id: "" }],
      ["identify", { email: "", phone_number: "+4712345678", external_id: "" }],
      ["identify", { email: "", phone_number: "+15551234567", external_id: "" }],
      ["identify", { email: "", phone_number: "+4712345678", external_id: "" }],
      ["identify", { email: "", phone_number: "", external_id: "" }],
      ["identify", { email: "", phone_number: "", external_id: "" }],
      ["identify", { email: "", phone_number: "", external_id: "" }],
    ]);
    for (const log of logs) expect(log).not.toHaveBeenCalled();
  });
});
