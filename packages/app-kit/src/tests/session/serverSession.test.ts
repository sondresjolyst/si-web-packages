import { describe, it, expect, afterEach, vi } from "vitest";
import { readServerSession, sessionGone } from "../../session";

const answer = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("readServerSession", () => {
  it("is gone when the server answers with no session", async () => {
    answer({});
    expect(await readServerSession()).toBe("gone");
  });

  it("is gone when the server answers null", async () => {
    answer(null);
    expect(await readServerSession()).toBe("gone");
  });

  it("is present when the server still has the session", async () => {
    answer({ user: { id: "u1" }, expires: "" });
    expect(await readServerSession()).toBe("present");
  });

  it("is unknown when the request fails, such as while a phone wakes", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await readServerSession()).toBe("unknown");
  });

  it("is unknown when the server answers with an error status", async () => {
    answer({}, 502);
    expect(await readServerSession()).toBe("unknown");
  });

  it("is unknown when the answer is not JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("<html>", { status: 200 }));
    expect(await readServerSession()).toBe("unknown");
  });

  it("reads next-auth's session endpoint without the cache", async () => {
    const fetch = answer({});
    await readServerSession();
    expect(fetch).toHaveBeenCalledWith("/api/auth/session", expect.objectContaining({ cache: "no-store" }));
  });

  it("reads the endpoint under another base path", async () => {
    const fetch = answer({});
    await readServerSession("/auth/");
    expect(fetch).toHaveBeenCalledWith("/auth/session", expect.anything());
  });

  it("gives up on a request that hangs, such as a socket left over from before a phone slept", async () => {
    vi.useFakeTimers();
    try {
      vi.spyOn(globalThis, "fetch").mockImplementation(
        (_input, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
          }),
      );
      const pending = readServerSession();
      await vi.advanceTimersByTimeAsync(10_000);
      expect(await pending).toBe("unknown");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shares one request between callers that ask at the same time", async () => {
    const fetch = answer({});
    const [first, second] = await Promise.all([readServerSession(), readServerSession()]);
    expect(first).toBe("gone");
    expect(second).toBe("gone");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("sessionGone", () => {
  it("is true only when the server confirms there is no session", async () => {
    answer({});
    expect(await sessionGone()).toBe(true);
  });

  it("is false when the session cannot be read", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await sessionGone()).toBe(false);
  });

  it("is false when the server still has the session", async () => {
    answer({ user: { id: "u1" } });
    expect(await sessionGone()).toBe(false);
  });
});
