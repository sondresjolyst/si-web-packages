import { describe, it, expect, afterEach, vi } from "vitest";
import { sessionGone } from "../../session";

const answer = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("sessionGone", () => {
  it("is true when the server answers with no session", async () => {
    answer({});
    expect(await sessionGone()).toBe(true);
  });

  it("is true when the server answers null", async () => {
    answer(null);
    expect(await sessionGone()).toBe(true);
  });

  it("is false when the server still has the session", async () => {
    answer({ user: { id: "u1" }, expires: "" });
    expect(await sessionGone()).toBe(false);
  });

  it("is false when the request fails, such as while a phone wakes", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await sessionGone()).toBe(false);
  });

  it("is false when the server answers with an error status", async () => {
    answer({}, 502);
    expect(await sessionGone()).toBe(false);
  });

  it("is false when the answer is not JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("<html>", { status: 200 }));
    expect(await sessionGone()).toBe(false);
  });

  it("reads next-auth's session endpoint without the cache", async () => {
    const fetch = answer({});
    await sessionGone();
    expect(fetch).toHaveBeenCalledWith("/api/auth/session", { cache: "no-store" });
  });

  it("reads the endpoint under another base path", async () => {
    const fetch = answer({});
    await sessionGone("/auth/");
    expect(fetch).toHaveBeenCalledWith("/auth/session", { cache: "no-store" });
  });
});
