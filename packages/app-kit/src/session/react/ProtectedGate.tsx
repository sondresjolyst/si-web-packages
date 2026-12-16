"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSessionGate } from "./useSessionGate";

/** Props for `ProtectedGate`. */
export interface ProtectedGateProps {
  /** The path a signed-out visitor, or a session dead on arrival, is sent to. */
  loginHref: string;
  /** The content shown while the page may not render yet. */
  fallback?: ReactNode | undefined;
  children: ReactNode;
}

/**
 * Renders a protected page only on a usable session, and keeps it rendered while the re-sign-in
 * prompt recovers the session. Never redirects while the prompt is open.
 */
export function ProtectedGate({ loginHref, fallback = null, children }: ProtectedGateProps) {
  const router = useRouter();
  const { status, promptOpen, recovering, usable, wasUsable, mayRender } = useSessionGate();

  useEffect(() => {
    // A page opened on a dead session must not render, or the user starts work they cannot save.
    // A session that dies later keeps the page, and the prompt recovers it in place. A session that
    // only failed to read keeps the page until the server says whether it is gone.
    if (promptOpen || recovering) return;
    if (status === "unauthenticated" || (status === "authenticated" && !usable && !wasUsable)) {
      // replace, so Back does not return to a page that only redirects again.
      router.replace(loginHref);
    }
  }, [status, usable, wasUsable, promptOpen, recovering, router, loginHref]);

  return mayRender ? children : fallback;
}
