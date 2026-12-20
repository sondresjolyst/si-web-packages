"use client";

import { useRef, useState } from "react";
import { Alert } from "../../ui/Alert";
import { withDefaults, type TextOverrides } from "../../ui/withDefaults";
import { defaultExternalSignInStrings, type ExternalSignInStrings } from "./externalSignInStrings";
import { startExternalSignIn } from "./externalSignIn";

/** Props for `ExternalSignInButton`. */
export interface ExternalSignInButtonProps {
  /** The provider's name at the API, such as `github`. */
  provider: string;
  /** The provider's authorize address, such as `GITHUB_AUTHORIZE_URL`. */
  authorizeUrl: string;
  /** The OAuth client id. It is public. */
  clientId: string;
  /** The path of the page that renders `ExternalSignInCallback`. */
  callbackPath: string;
  /** Where the user goes after signing in. Only a path on this site is used. */
  returnTo?: string | undefined;
  strings?: TextOverrides<ExternalSignInStrings> | undefined;
}

/** A button that sends the user to an OAuth provider to sign in. The callback page finishes the sign-in. */
export function ExternalSignInButton({
  provider,
  authorizeUrl,
  clientId,
  callbackPath,
  returnTo,
  strings,
}: ExternalSignInButtonProps) {
  const text = withDefaults(defaultExternalSignInStrings, strings);
  const [starting, setStarting] = useState(false);
  const [failed, setFailed] = useState(false);
  // A second click can arrive before the button is disabled.
  const busy = useRef(false);

  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    setFailed(false);
    setStarting(true);
    try {
      await startExternalSignIn({ provider, authorizeUrl, clientId, callbackPath, returnTo });
    } catch {
      busy.current = false;
      setFailed(true);
      setStarting(false);
    }
  };

  return (
    <div className="space-y-4">
      {failed && <Alert variant="error">{text.failed}</Alert>}
      <button
        type="button"
        onClick={start}
        disabled={starting}
        className="w-full rounded-button bg-button-primary-bg text-button-primary-text font-semibold py-2.5 hover:brightness-95 disabled:opacity-60 transition"
      >
        {starting ? text.signingIn : text.signIn}
      </button>
    </div>
  );
}
