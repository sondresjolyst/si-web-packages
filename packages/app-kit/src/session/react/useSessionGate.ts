"use client";

import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useContext, useEffect, useState, useSyncExternalStore } from "react";
import { getSessionPromptOpen, isTerminalSessionError, subscribeSessionPrompt } from "../expiry";
import { readServerSession } from "../serverSession";
import { AuthBasePathContext } from "./authBasePath";

// How often a session that cannot be read is asked about again, while the page is visible.
const RECHECK_MS = 15 * 1000;

// Makes next-auth's provider read the session again. The provider keeps null after a failed read and
// skips its own refetches from then on. It still answers its cross-tab message, which arrives as a
// storage event, so this sends that message to the tab itself.
function rereadProviderSession(): void {
  const message = { event: "session", data: { trigger: "getSession" }, timestamp: Math.floor(Date.now() / 1000) };
  window.dispatchEvent(new StorageEvent("storage", { key: "nextauth.message", newValue: JSON.stringify(message) }));
}

/**
 * Checks whether a protected page may render, and whether it must stay rendered.
 *
 * Every gate on the way down should use this, so they all agree. A nested layout that decides on
 * its own can blank the page. That undoes the in-place recovery the re-sign-in prompt exists for.
 */
export function useSessionGate() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const promptOpen = useSyncExternalStore(
    subscribeSessionPrompt,
    getSessionPromptOpen,
    () => false,
  );

  // The jwt callback copies its error onto the session. Read it without requiring the app to have
  // added `error` to next-auth's Session type.
  const error = (session as { error?: string } | null)?.error;
  const usable = status === "authenticated" && !isTerminalSessionError(error);

  // The path that last rendered on a healthy session. Keyed by path, so each page checks again. A
  // session that died on the previous page cannot pass a fresh form.
  // Set during render, which is React's supported way to derive state from changing inputs.
  // It starts as undefined, not null, because usePathname can return null.
  const [usableAt, setUsableAt] = useState<string | null | undefined>(undefined);
  if (usable && usableAt !== pathname) setUsableAt(pathname);
  const wasUsable = usableAt === pathname;

  // next-auth reports a signed-out status when its session request fails, such as while a phone
  // wakes or when the app starts with no network. The server is asked before that counts as a
  // sign-out. The answer holds while the status stays signed out, so a signed-out visitor costs one
  // read, not one per page.
  const basePath = useContext(AuthBasePathContext);
  const signedOut = status === "unauthenticated";
  const [confirmedGone, setConfirmedGone] = useState(false);
  if (!signedOut && confirmedGone) setConfirmedGone(false);
  const checking = signedOut && !confirmedGone;

  useEffect(() => {
    if (!checking) return;
    let stopped = false;
    const check = async () => {
      const state = await readServerSession(basePath);
      if (stopped) return;
      if (state === "gone") setConfirmedGone(true);
      else if (state === "present") rereadProviderSession();
    };
    const recheck = () => {
      if (document.visibilityState === "visible") void check();
    };
    void check();
    window.addEventListener("online", recheck);
    document.addEventListener("visibilitychange", recheck);
    const timer = window.setInterval(recheck, RECHECK_MS);
    return () => {
      stopped = true;
      window.removeEventListener("online", recheck);
      document.removeEventListener("visibilitychange", recheck);
      window.clearInterval(timer);
    };
  }, [checking, basePath]);

  // The page is already open, and the prompt is recovering the session in place or the server is
  // being asked whether it is still there.
  const recovering = (promptOpen || checking) && wasUsable;

  return {
    session,
    status,
    promptOpen,
    usable,
    wasUsable,
    recovering,
    /** True while a signed-out status waits for the server to confirm it. Nothing should redirect then. */
    checking,
    /**
     * Whether the page may render. Every gate on the way down uses this one answer. A layout that
     * decides it again can blank the page that the gate above it chose to keep.
     */
    mayRender:
      recovering ||
      !(
        (status === "loading" && !wasUsable) ||
        status === "unauthenticated" ||
        (!usable && !wasUsable)
      ),
  };
}

/** What `useSessionGate` returns. */
export type SessionGate = ReturnType<typeof useSessionGate>;
