// Plain values, with no "use client", so a server component can import them.

/** The text of `ExternalSignInButton` and `ExternalSignInCallback`. Pass the app's own language. The defaults are English. */
export interface ExternalSignInStrings {
  /** The button's label. An app usually names the provider, such as "Sign in with GitHub". */
  signIn: string;
  signingIn: string;
  /** For an account the API does not let in. */
  notAllowed: string;
  failed: string;
  /** For a login the API has locked after too many failed sign-ins. */
  lockedOut: string;
  unavailable: string;
  /** For a sign-in that was left open too long, was opened twice, or did not start on this device. */
  expired: string;
  tryAgain: string;
}

export const defaultExternalSignInStrings: ExternalSignInStrings = {
  signIn: "Sign in",
  signingIn: "Signing in…",
  notAllowed: "This account is not allowed to sign in.",
  failed: "Sign-in failed.",
  lockedOut: "Too many failed attempts. This login is temporarily locked, try again later.",
  unavailable: "Sign-in is unavailable right now. Try again shortly.",
  expired: "This sign-in has expired.",
  tryAgain: "Try again",
};
