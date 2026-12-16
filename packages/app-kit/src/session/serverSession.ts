/** next-auth's default base path, where its session endpoint lives. */
export const DEFAULT_AUTH_BASE_PATH = "/api/auth";

/**
 * What the server says about the session. `present` and `gone` are the server's answer. `unknown`
 * means there was no usable answer: the request failed, the status was an error, or the body was
 * not JSON.
 */
export type ServerSessionState = "present" | "gone" | "unknown";

// Callers that ask at the same time share one request, so several gates and clients reacting to the
// same failure do not each read the session.
const inFlight = new Map<string, Promise<ServerSessionState>>();

// A socket left over from before a phone slept can hang. The read gives up after this and answers
// unknown, so the next check starts a fresh request.
const READ_TIMEOUT_MS = 10_000;

async function read(url: string): Promise<ServerSessionState> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), READ_TIMEOUT_MS);
  try {
    const response = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!response.ok) return "unknown";
    const body: unknown = await response.json();
    if (body === null) return "gone";
    if (typeof body !== "object") return "unknown";
    return Object.keys(body).length === 0 ? "gone" : "present";
  } catch {
    return "unknown";
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Asks next-auth's session endpoint about the session. `getSession` returns null both when there is
 * no session and when its request fails, for example while a phone wakes and its network is not back
 * yet. This tells the two apart.
 *
 * `basePath` is next-auth's base path. It defaults to `/api/auth`.
 */
export function readServerSession(basePath = DEFAULT_AUTH_BASE_PATH): Promise<ServerSessionState> {
  const url = `${basePath.replace(/\/$/, "")}/session`;
  const existing = inFlight.get(url);
  if (existing) return existing;
  const pending = read(url).finally(() => inFlight.delete(url));
  inFlight.set(url, pending);
  return pending;
}

/** Checks whether the server confirms there is no session. A failed read is not a confirmation. */
export async function sessionGone(basePath = DEFAULT_AUTH_BASE_PATH): Promise<boolean> {
  return (await readServerSession(basePath)) === "gone";
}
