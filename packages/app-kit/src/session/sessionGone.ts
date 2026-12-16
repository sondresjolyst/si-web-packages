/**
 * Asks next-auth's session endpoint whether the session is gone. `getSession` answers null both
 * when there is no session and when its request fails, for example while a phone wakes and its
 * network is not back yet. Only an answer from the server that holds no session counts as gone. A
 * failed request, an error status or an answer that is not JSON does not.
 *
 * `basePath` is next-auth's base path. It defaults to `/api/auth`.
 */
export async function sessionGone(basePath = "/api/auth"): Promise<boolean> {
  try {
    const response = await fetch(`${basePath.replace(/\/$/, "")}/session`, { cache: "no-store" });
    if (!response.ok) return false;
    const body: unknown = await response.json();
    return body === null || (typeof body === "object" && Object.keys(body).length === 0);
  } catch {
    return false;
  }
}
