// Test doubles for the modules every app's tests mock. Import them inside the vi.mock factory, which
// vitest hoists above the file's own imports:
//
//   vi.mock("next-auth/react", async () => (await import("@sjolystinnovation/app-kit/testing")).nextAuthMock());
//
// The test then imports the same module instance to set the state and read the spies, and calls
// resetTestMocks before each test, since the state lives for the whole file.
import type { ReactNode } from "react";
import type { Session } from "next-auth";
import { vi } from "vitest";

type SessionStatus = "loading" | "authenticated" | "unauthenticated";

/** What `useSession` returns, and the next-auth calls as spies. `update` is the one `useSession` returns. */
export const auth = {
  state: { data: null, status: "unauthenticated" } as { data: Session | null; status: SessionStatus },
  signIn: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  update: vi.fn(),
};

/** Builds a signed-in session with `roles`. Defaults to an admin. */
export function makeSession({ roles = ["Admin"], ...overrides }: Partial<Session> & { roles?: string[] } = {}): Session {
  return {
    user: { id: "1", name: "admin", email: "a@b.no", roles },
    accessToken: "token",
    expires: "",
    ...overrides,
  };
}

// The gates ask next-auth's session endpoint before they treat a signed-out status as real. This
// answers that endpoint from `auth.state` and passes every other request to the fetch underneath. A
// test that mocks fetch itself replaces it until its mocks are restored.
const SESSION_ENDPOINT = /\/auth\/session(\?|$)/;
const ANSWERS_SESSION = Symbol.for("@sjolystinnovation/app-kit/testing/session-endpoint");

function answerSessionEndpoint(): void {
  const current = globalThis.fetch as (typeof fetch & { [ANSWERS_SESSION]?: true }) | undefined;
  if (current?.[ANSWERS_SESSION]) return;
  const underneath = current;
  const stub = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (SESSION_ENDPOINT.test(url)) {
      return Promise.resolve(new Response(JSON.stringify(auth.state.data ?? {}), { status: 200 }));
    }
    if (!underneath) return Promise.reject(new TypeError("fetch is not available"));
    return underneath(input, init);
  };
  globalThis.fetch = Object.assign(stub, { [ANSWERS_SESSION]: true as const }) as typeof fetch;
}

/** Signs in with `session`, signs out with null, or leaves the session loading. */
export function setSession(session: Session | null | "loading"): void {
  answerSessionEndpoint();
  auth.state =
    session === "loading"
      ? { data: null, status: "loading" }
      : session === null
        ? { data: null, status: "unauthenticated" }
        : { data: session, status: "authenticated" };
}

/** Builds the `next-auth/react` module, reading `auth`. */
export function nextAuthMock() {
  return {
    useSession: () => ({ ...auth.state, update: (...args: unknown[]) => auth.update(...args) }),
    signIn: (...args: unknown[]) => auth.signIn(...args),
    signOut: (...args: unknown[]) => auth.signOut(...args),
    getSession: (...args: unknown[]) => auth.getSession(...args),
    SessionProvider: ({ children }: { children?: ReactNode }) => children,
  };
}

/** The current URL and the router's calls as spies. */
export const navigation = {
  pathname: "/",
  searchParams: new URLSearchParams(),
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), back: vi.fn(), forward: vi.fn(), prefetch: vi.fn() },
};

/** Builds the `next/navigation` hooks, reading `navigation`. */
export function nextNavigationMock() {
  return {
    useRouter: () => navigation.router,
    usePathname: () => navigation.pathname,
    useSearchParams: () => navigation.searchParams,
  };
}

/** The toast calls as spies. */
export const toastSpies = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
  message: vi.fn(),
  loading: vi.fn(),
  promise: vi.fn(),
  dismiss: vi.fn(),
};

/** Builds the `sonner` module, or `@sjolystinnovation/app-kit/toast`. A bare `toast(text)` goes to `toastSpies.message`. */
export function toastMock() {
  const toast = Object.assign((...args: unknown[]) => toastSpies.message(...args), {
    success: (...args: unknown[]) => toastSpies.success(...args),
    error: (...args: unknown[]) => toastSpies.error(...args),
    info: (...args: unknown[]) => toastSpies.info(...args),
    warning: (...args: unknown[]) => toastSpies.warning(...args),
    message: (...args: unknown[]) => toastSpies.message(...args),
    loading: (...args: unknown[]) => toastSpies.loading(...args),
    promise: (...args: unknown[]) => toastSpies.promise(...args),
    dismiss: (...args: unknown[]) => toastSpies.dismiss(...args),
  });
  return { toast, Toaster: () => null };
}

/** Signs out, goes back to `/`, and clears every spy's calls and answers. */
export function resetTestMocks(): void {
  setSession(null);
  navigation.pathname = "/";
  navigation.searchParams = new URLSearchParams();
  for (const spy of [auth.signIn, auth.signOut, auth.getSession, auth.update, ...Object.values(navigation.router), ...Object.values(toastSpies)]) {
    spy.mockReset();
  }
}
