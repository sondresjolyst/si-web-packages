import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ExternalSignInButton, ExternalSignInCallback, GITHUB_AUTHORIZE_URL } from "../../../session/react";
import { SIGN_IN_ERRORS } from "../../../session/expiry";

const { signIn, push, refresh } = vi.hoisted(() => ({ signIn: vi.fn(), push: vi.fn(), refresh: vi.fn() }));

vi.mock("next-auth/react", () => ({ signIn: (...args: unknown[]) => signIn(...args) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

const KEY = "appkit.externalSignIn";
const ORIGIN = window.location.origin;

function stored(extra: Record<string, unknown> = {}) {
  sessionStorage.setItem(
    KEY,
    JSON.stringify({ provider: "github", state: "state-1", verifier: "verifier-1", returnTo: "/orders", redirectUri: `${ORIGIN}/login/callback`, ...extra }),
  );
}

function arriveAt(search: string) {
  window.history.replaceState(null, "", `/login/callback${search}`);
}

function renderCallback() {
  return render(<ExternalSignInCallback redirectTo="/admin" loginHref="/login" />);
}

beforeEach(() => {
  signIn.mockReset().mockResolvedValue({ ok: true, url: "/" });
  push.mockReset();
  refresh.mockReset();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("ExternalSignInButton", () => {
  it("stores state and verifier and redirects with an S256 challenge", async () => {
    const assign = vi.fn();
    const original = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { origin: original.origin, set href(value: string) { assign(value); } },
    });
    try {
      render(
        <ExternalSignInButton
          provider="github"
          authorizeUrl={GITHUB_AUTHORIZE_URL}
          clientId="client-1"
          callbackPath="/login/callback"
          returnTo="/orders"
        />,
      );
      await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
      await waitFor(() => expect(assign).toHaveBeenCalledOnce());

      const entry = JSON.parse(sessionStorage.getItem(KEY) as string);
      expect(entry).toMatchObject({ provider: "github", returnTo: "/orders" });
      expect(entry.verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);

      const url = new URL(assign.mock.calls[0]![0] as string);
      expect(`${url.origin}${url.pathname}`).toBe(GITHUB_AUTHORIZE_URL);
      expect(url.searchParams.get("client_id")).toBe("client-1");
      expect(url.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/login/callback`);
      expect(url.searchParams.get("state")).toBe(entry.state);
      expect(url.searchParams.get("code_challenge_method")).toBe("S256");

      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(entry.verifier));
      const expected = btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
      expect(url.searchParams.get("code_challenge")).toBe(expected);
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: original });
    }
  });
});

describe("ExternalSignInButton clicks", () => {
  it("button ignores a second click while starting", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const original = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { origin: original.origin, set href(_value: string) { /* the redirect is not followed */ } },
    });
    try {
      render(<ExternalSignInButton provider="github" authorizeUrl={GITHUB_AUTHORIZE_URL} clientId="c" callbackPath="/cb" />);
      const button = screen.getByRole("button", { name: "Sign in" });
      const first = userEvent.click(button);
      button.click();
      await first;
      await waitFor(() => expect(setItem).toHaveBeenCalled());
      expect(setItem.mock.calls.filter(([key]) => key === KEY)).toHaveLength(1);
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: original });
      setItem.mockRestore();
    }
  });
});

describe("ExternalSignInCallback", () => {
  it("signs in with the stored verifier and goes to returnTo", async () => {
    stored();
    arriveAt("?code=abc&state=state-1");
    renderCallback();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/orders"));
    expect(refresh).toHaveBeenCalledOnce();
    expect(signIn).toHaveBeenCalledWith("external", {
      provider: "github",
      code: "abc",
      codeVerifier: "verifier-1",
      redirectUri: `${ORIGIN}/login/callback`,
      redirect: false,
    });
  });

  it("goes to redirectTo when no returnTo was stored", async () => {
    stored({ returnTo: undefined });
    arriveAt("?code=abc&state=state-1");
    renderCallback();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin"));
  });

  it.each([
    "https://evil.example/",
    "//evil.example/",
    "/" + String.fromCharCode(92) + "evil.example/",
    "/" + String.fromCharCode(9) + "/evil.example",
    "/" + String.fromCharCode(10) + "/evil.example",
  ])(
    "callback ignores a returnTo that leaves the site (%s)",
    async (returnTo) => {
      stored({ returnTo });
      arriveAt("?code=abc&state=state-1");
      renderCallback();

      await waitFor(() => expect(push).toHaveBeenCalledWith("/admin"));
    },
  );

  it("goes to the resolved path of a returnTo with a query", async () => {
    stored({ returnTo: "/orders?tab=2#top" });
    arriveAt("?code=abc&state=state-1");
    renderCallback();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/orders?tab=2#top"));
  });

  it("sends the redirect uri the button used", async () => {
    stored({ redirectUri: `${ORIGIN}/login/callback/` });
    arriveAt("?code=abc&state=state-1");
    window.history.replaceState(null, "", "/login/callback?code=abc&state=state-1");
    renderCallback();

    await waitFor(() => expect(signIn).toHaveBeenCalled());
    expect(signIn.mock.calls[0]![1]).toMatchObject({ redirectUri: `${ORIGIN}/login/callback/` });
  });

  it("shows lockedOut when the account is locked", async () => {
    stored();
    arriveAt("?code=abc&state=state-1");
    signIn.mockResolvedValue({ error: SIGN_IN_ERRORS.lockedOut });
    renderCallback();

    expect(await screen.findByRole("alert")).toHaveTextContent("temporarily locked");
  });

  it("shows expired and never calls signIn when the state does not match", async () => {
    stored();
    arriveAt("?code=abc&state=other");
    renderCallback();

    expect(await screen.findByRole("alert")).toHaveTextContent("This sign-in has expired.");
    expect(signIn).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Try again" })).toHaveAttribute("href", "/login");
  });

  it("shows expired and never calls signIn when there is no stored entry", async () => {
    arriveAt("?code=abc&state=state-1");
    renderCallback();

    expect(await screen.findByRole("alert")).toHaveTextContent("This sign-in has expired.");
    expect(signIn).not.toHaveBeenCalled();
  });

  it("removes the stored entry so a reload cannot reuse it", async () => {
    stored();
    arriveAt("?code=abc&state=state-1");
    const first = renderCallback();
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(sessionStorage.getItem(KEY)).toBeNull();

    first.unmount();
    signIn.mockClear();
    renderCallback();
    expect(await screen.findByRole("alert")).toHaveTextContent("This sign-in has expired.");
    expect(signIn).not.toHaveBeenCalled();
  });

  it("shows failed when GitHub returns error=access_denied", async () => {
    stored();
    arriveAt("?error=access_denied&state=state-1");
    renderCallback();

    expect(await screen.findByRole("alert")).toHaveTextContent("Sign-in failed.");
    expect(signIn).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it("shows notAllowed when the API refuses the account", async () => {
    stored();
    arriveAt("?code=abc&state=state-1");
    signIn.mockResolvedValue({ error: SIGN_IN_ERRORS.notAllowed });
    renderCallback();

    expect(await screen.findByRole("alert")).toHaveTextContent("This account is not allowed to sign in.");
    expect(push).not.toHaveBeenCalled();
  });

  it("shows unavailable when the API cannot be reached", async () => {
    stored();
    arriveAt("?code=abc&state=state-1");
    signIn.mockResolvedValue({ error: SIGN_IN_ERRORS.unavailable });
    renderCallback();

    expect(await screen.findByRole("alert")).toHaveTextContent("Sign-in is unavailable right now.");
  });

  it("shows failed for any other refusal", async () => {
    stored();
    arriveAt("?code=abc&state=state-1");
    signIn.mockResolvedValue({ error: SIGN_IN_ERRORS.externalFailed });
    renderCallback();

    expect(await screen.findByRole("alert")).toHaveTextContent("Sign-in failed.");
  });
});
