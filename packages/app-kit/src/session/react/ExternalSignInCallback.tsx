"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authLinkClassName, authPageClassName } from "../../ui/authClasses";
import { Alert } from "../../ui/Alert";
import { withDefaults, type TextOverrides } from "../../ui/withDefaults";
import { SIGN_IN_ERRORS } from "../expiry";
import { defaultExternalSignInStrings, type ExternalSignInStrings } from "./externalSignInStrings";
import { sameSitePath, takeExternalSignInEntry } from "./externalSignIn";

/** Props for `ExternalSignInCallback`. */
export interface ExternalSignInCallbackProps {
  /** Where a signed-in user goes when the sign-in has no `returnTo` of its own. */
  redirectTo: string;
  /** The sign-in page's path, for the link to try again. */
  loginHref: string;
  strings?: TextOverrides<ExternalSignInStrings> | undefined;
}

type Problem = "notAllowed" | "lockedOut" | "failed" | "unavailable" | "expired";

function problemOf(error: string): Problem {
  if (error === SIGN_IN_ERRORS.notAllowed) return "notAllowed";
  if (error === SIGN_IN_ERRORS.lockedOut) return "lockedOut";
  if (error === SIGN_IN_ERRORS.unavailable) return "unavailable";
  return "failed";
}

/**
 * The page the OAuth provider sends the user back to. It checks the `state` against the one
 * `startExternalSignIn` stored, signs in through the `external` provider, then goes to the stored
 * `returnTo` or to `redirectTo` and refreshes the page's server data.
 */
export function ExternalSignInCallback({ redirectTo, loginHref, strings }: ExternalSignInCallbackProps) {
  const text = withDefaults(defaultExternalSignInStrings, strings);
  const router = useRouter();
  const [problem, setProblem] = useState<Problem | null>(null);
  // The effect runs twice in development. The second run would find the entry gone.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    // The entry is removed before anything else, so a reload cannot use it again.
    const entry = takeExternalSignInEntry();

    const early: Problem | null =
      !entry || !state || entry.state !== state ? "expired" : params.get("error") || !code ? "failed" : null;
    void (async () => {
      if (early || !entry || !code) {
        setProblem(early ?? "failed");
        return;
      }
      try {
        const result = await signIn("external", {
          provider: entry.provider,
          code,
          codeVerifier: entry.verifier,
          redirectUri: entry.redirectUri,
          redirect: false,
        });
        if (result?.error) {
          setProblem(problemOf(result.error));
          return;
        }
        if (!result?.ok) {
          setProblem("failed");
          return;
        }
        router.push(sameSitePath(entry.returnTo) ?? redirectTo);
        router.refresh();
      } catch {
        setProblem("failed");
      }
    })();
  }, [redirectTo, router]);

  return (
    <div className={authPageClassName}>
      {problem ? (
        <div className="space-y-4">
          <Alert variant="error">{text[problem]}</Alert>
          <p className="text-sm text-auth-text">
            <Link href={loginHref} className={authLinkClassName}>{text.tryAgain}</Link>
          </p>
        </div>
      ) : (
        <p role="status" className="text-sm text-auth-text">{text.signingIn}</p>
      )}
    </div>
  );
}
