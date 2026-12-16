import { describe, it, expect, afterAll, afterEach, beforeAll, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { useSession } from "next-auth/react";
import { AppSessionProvider, ProtectedGate } from "../../session/react";

// The real next-auth provider, not a mock, because the recovery depends on how it handles a failed read.
const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: (...args: unknown[]) => replace(...args) }),
  usePathname: () => "/garage",
}));

const signedIn = { user: { id: "1", name: "rider", email: "r@b.no" }, expires: "2999-01-01T00:00:00.000Z" };
// next-auth's client logger posts errors to /_log. That post always succeeds here.
const isLog = (input: unknown) => String(input).endsWith("/_log");
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });

function Status() {
  return <p>status: {useSession().status}</p>;
}

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  document.dispatchEvent(new Event("visibilitychange"));
}

// One fetch for the whole file. next-auth's logger can post after a test ends, and that post must
// not reach the real fetch.
let answer: () => Promise<Response> = async () => json(signedIn);
beforeAll(() => {
  vi.stubGlobal("fetch", (input: unknown) => (isLog(input) ? Promise.resolve(json({})) : answer()));
});
afterAll(() => vi.unstubAllGlobals());

afterEach(() => {
  vi.restoreAllMocks();
  replace.mockClear();
  setVisibility("visible");
});

describe("a phone waking with no network yet", () => {
  it("keeps the page and comes back signed in once the network returns", async () => {
    let network = true;
    answer = async () => {
      if (!network) throw new TypeError("Failed to fetch");
      return json(signedIn);
    };
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <AppSessionProvider>
        <Status />
        <ProtectedGate loginHref="/login">
          <p>garage</p>
        </ProtectedGate>
      </AppSessionProvider>,
    );
    await screen.findByText("status: authenticated");
    expect(screen.getByText("garage")).toBeInTheDocument();

    // The phone wakes. next-auth reads the session on visibility, the read fails, and the provider
    // now says signed out.
    network = false;
    await act(async () => setVisibility("visible"));
    await screen.findByText("status: unauthenticated");
    expect(screen.getByText("garage")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();

    // The network is back.
    network = true;
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });

    await screen.findByText("status: authenticated");
    expect(screen.getByText("garage")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends the user to sign in when the server says the session is gone", async () => {
    answer = async () => json(signedIn);
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <AppSessionProvider>
        <ProtectedGate loginHref="/login">
          <p>garage</p>
        </ProtectedGate>
      </AppSessionProvider>,
    );
    await screen.findByText("garage");

    answer = async () => {
      throw new TypeError("Failed to fetch");
    };
    await act(async () => setVisibility("visible"));
    expect(replace).not.toHaveBeenCalled();

    answer = async () => json({});
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  });

  it("opens the page once the network returns when the app started without it", async () => {
    let network = false;
    answer = async () => {
      if (!network) throw new TypeError("Failed to fetch");
      return json(signedIn);
    };
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <AppSessionProvider>
        <Status />
        <ProtectedGate loginHref="/login" fallback={<p>waiting</p>}>
          <p>garage</p>
        </ProtectedGate>
      </AppSessionProvider>,
    );
    await screen.findByText("status: unauthenticated");
    await act(async () => {});
    expect(screen.getByText("waiting")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();

    network = true;
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });

    await screen.findByText("garage");
    expect(replace).not.toHaveBeenCalled();
  });
});
