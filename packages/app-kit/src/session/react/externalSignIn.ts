/** GitHub's OAuth authorize address, for `ExternalSignInButton` and `startExternalSignIn`. */
export const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";

/** Where the sign-in keeps its state between the redirect out and the callback. */
export const EXTERNAL_SIGN_IN_STORAGE_KEY = "appkit.externalSignIn";

/** What `startExternalSignIn` stores for the callback page. */
export interface ExternalSignInEntry {
  provider: string;
  state: string;
  verifier: string;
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
  const entry: ExternalSignInEntry = { provider: settings.provider, state, verifier, returnTo: settings.returnTo };
  sessionStorage.setItem(EXTERNAL_SIGN_IN_STORAGE_KEY, JSON.stringify(entry));

  const url = new URL(settings.authorizeUrl);
  url.searchParams.set("client_id", settings.clientId);
  url.searchParams.set("redirect_uri", `${window.location.origin}${settings.callbackPath}`);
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
    if (!entry || typeof entry.provider !== "string" || typeof entry.state !== "string" || typeof entry.verifier !== "string") {
      return null;
    }
    return {
      provider: entry.provider,
      state: entry.state,
      verifier: entry.verifier,
      returnTo: typeof entry.returnTo === "string" ? entry.returnTo : undefined,
    };
  } catch {
    return null;
  }
}

/** Tells whether a path stays on this site: one slash first, and no second slash or backslash after it. */
export function isSameSitePath(path: string | undefined): path is string {
  return typeof path === "string" && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\");
}
