"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { DEFAULT_AUTH_BASE_PATH } from "../serverSession";
import { AuthBasePathContext } from "./authBasePath";

/** Four minutes, shorter than the five minutes before expiry when a refresh falls due. */
const SESSION_POLL_SECONDS = 4 * 60;

/** Props for `AppSessionProvider`. */
export interface AppSessionProviderProps {
  /** The seconds between session reads. Defaults to four minutes. */
  refetchInterval?: number | undefined;
  /** next-auth's base path. Defaults to `/api/auth`. */
  basePath?: string | undefined;
  children: ReactNode;
}

/**
 * Wraps next-auth's `SessionProvider` and reads the session again on a timer. Each read lets the jwt
 * callback renew the access token ahead of expiry, so an open tab stays usable and does not find a
 * dead session on the next save. It also keeps what `useSession` reports in this tab up to date.
 * next-auth polls only once a session exists, so signed-out visitors cost nothing.
 */
export function AppSessionProvider({
  refetchInterval = SESSION_POLL_SECONDS,
  basePath = DEFAULT_AUTH_BASE_PATH,
  children,
}: AppSessionProviderProps) {
  return (
    <AuthBasePathContext.Provider value={basePath}>
      <SessionProvider refetchInterval={refetchInterval} basePath={basePath}>
        {children}
      </SessionProvider>
    </AuthBasePathContext.Provider>
  );
}
