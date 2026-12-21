/** GitHub's OAuth authorize address, for `ExternalSignInButton` and `startExternalSignIn`. */
export const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";

/** Where the sign-in keeps its state between the redirect out and the callback. */
export const EXTERNAL_SIGN_IN_STORAGE_KEY = "appkit.externalSignIn";

/** What `startExternalSignIn` stores for the callback page. */
export interface ExternalSignInEntry {
  provider: string;
  state: string;
  verifier: string;
  redirectUri: string;
  returnTo?: string | undefined;
}

/** Settings for `startExternalSignIn`. */
export interface ExternalSignInSettings {
  /** The provider's name at the API, such as `github`. */
  provider: string;
  /** The provider's authorize address. */
  authorizeUrl: string;
  /** The OAuth client id. It is public. */
  clientId: string;
  /** The callback page's path. The provider sends the user back to this path on the app's own origin. */
  callbackPath: string;
  /** Where the user goes after signing in. Only a path on this site is used. */
  returnTo?: string | undefined;
}

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomToken(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

/**
 * Starts an OAuth sign-in with PKCE. It keeps a random `state` and the PKCE verifier in
 * `sessionStorage`, then sends the browser to the provider. The callback page checks them.
 */
export async function startExternalSignIn(settings: ExternalSignInSettings): Promise<void> {
  const state = randomToken();
  const verifier = randomToken();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const redirectUri = `${window.location.origin}${settings.callbackPath}`;
  const entry: ExternalSignInEntry = { provider: settings.provider, state, verifier, redirectUri, returnTo: settings.returnTo };
  sessionStorage.setItem(EXTERNAL_SIGN_IN_STORAGE_KEY, JSON.stringify(entry));

  const url = new URL(settings.authorizeUrl);
  url.searchParams.set("client_id", settings.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", base64Url(new Uint8Array(digest)));
  url.searchParams.set("code_challenge_method", "S256");
  window.location.href = url.toString();
}

/** Reads the stored entry and removes it, so a reload cannot use it twice. Null when it is missing or unreadable. */
export function takeExternalSignInEntry(): ExternalSignInEntry | null {
  let raw: string | null;
  try {
    raw = sessionStorage.getItem(EXTERNAL_SIGN_IN_STORAGE_KEY);
    sessionStorage.removeItem(EXTERNAL_SIGN_IN_STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const entry = JSON.parse(raw) as Partial<ExternalSignInEntry> | null;
    if (!entry || typeof entry.provider !== "string" || typeof entry.state !== "string" || typeof entry.verifier !== "string" || typeof entry.redirectUri !== "string") {
      return null;
    }
    return {
      provider: entry.provider,
      state: entry.state,
      verifier: entry.verifier,
      redirectUri: entry.redirectUri,
      returnTo: typeof entry.returnTo === "string" ? entry.returnTo : undefined,
    };
  } catch {
    return null;
  }
}

// A control character or a backslash, found by character code.
function hasUnsafeCharacter(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return true;
  }
  return false;
}

/**
 * Resolves a path against this site and returns its path, query and hash. Null when the value is not
 * a path on this site. A control character or a backslash is refused, because the URL parser strips
 * or rewrites them and a path such as "/<tab>/evil.example" would become "//evil.example".
 */
export function sameSitePath(path: string | undefined): string | null {
  if (typeof path !== "string" || !path.startsWith("/") || hasUnsafeCharacter(path)) return null;
  try {
    const url = new URL(path, window.location.origin);
    // Dot segments can leave a path that starts with two slashes, which router.push reads as another host.
    if (url.origin !== window.location.origin || url.pathname.startsWith("//")) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
