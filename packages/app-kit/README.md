# @sjolystinnovation/app-kit

[![npm](https://img.shields.io/npm/v/@sjolystinnovation/app-kit.svg)](https://www.npmjs.com/package/@sjolystinnovation/app-kit)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](https://github.com/sondresjolyst/si-web-packages/blob/main/packages/app-kit/LICENSE)

Building blocks for Next.js apps that sign in against a JWT API through next-auth.

The package is for Next.js App Router apps that share one ASP.NET Core API, such as one built on the
SjolystInnovation.AppKit .NET packages. It holds the code those apps have in common: next-auth
sign-in and token refresh, an axios client, error messages a user can read, session gates and the
re-sign-in prompt, form drafts, admin forms, page sections, SEO helpers, and the Next config with
security headers. Each part is a separate entry point, so an app imports only what it uses.

## Contents

- [Install](#install)
- [Entry points](#entry-points)
- [Root entry point](#root-entry-point)
- [`next-config`](#sjolystinnovationapp-kitnext-config)
- [`auth`](#sjolystinnovationapp-kitauth) and [`next-auth`](#sjolystinnovationapp-kitnext-auth)
- [`session`](#sjolystinnovationapp-kitsession) and [`session/react`](#sjolystinnovationapp-kitsessionreact)
- [`api`](#sjolystinnovationapp-kitapi) and [`server`](#sjolystinnovationapp-kitserver)
- [`company`](#sjolystinnovationapp-kitcompany)
- [`forms`](#sjolystinnovationapp-kitforms), [`toast`](#sjolystinnovationapp-kittoast), and [`validation`](#sjolystinnovationapp-kitvalidation)
- [`ui`](#sjolystinnovationapp-kitui)
- [`admin`](#sjolystinnovationapp-kitadmin)
- [`branding`](#sjolystinnovationapp-kitbranding) and [`branding/server`](#sjolystinnovationapp-kitbrandingserver)
- [`markdown`](#sjolystinnovationapp-kitmarkdown), [`legal`](#sjolystinnovationapp-kitlegal), and [`sections`](#sjolystinnovationapp-kitsections)
- [`seo`](#sjolystinnovationapp-kitseo) and [`seo/og`](#sjolystinnovationapp-kitseoog)
- [`payments`](#sjolystinnovationapp-kitpayments)
- [`consent`](#sjolystinnovationapp-kitconsent)
- [`locales/nb`](#sjolystinnovationapp-kitlocalesnb)
- [`testing`](#sjolystinnovationapp-kittesting)
- [Theming](#theming)
- [Requirements](#requirements)

## Install

```sh
npm install @sjolystinnovation/app-kit
```

Next.js 16 and React 19 are required peer dependencies. The other peers are optional. Install the
ones the entry points you import need:

| Peer dependency | Needed by |
| --- | --- |
| `@heroicons/react` 2 | `ui`, `admin`, `branding`, `sections`, `payments`, and `session/react` |
| `next-auth` 4.24 or later | `auth`, `api`, `server`, `session/react`, `admin`, and `testing` |
| `axios` 1.20 or later | `auth`, `api`, `admin`, and `branding` |
| `sonner` 2 | `toast`, `admin`, `branding`, and `sections` |
| `zod` 4 | `validation` |
| `react-markdown` 10, `remark-gfm` 4, and `rehype-sanitize` 6 | `markdown`, `legal`, and `sections` |
| `vitest` 5 | `testing` |

Every other entry point, such as the root entry, `next-config`, `seo`, `forms`, `legal`, `company`,
`consent`, or `locales/nb`, works without `@heroicons/react`. Install a single copy of `sonner`, because two
copies keep two separate toast stores. `jsonwebtoken` comes with the package.

For a site without sign-in, which uses only entries such as the root entry, `ui`, `seo`, `company`,
or `next-config`:

```sh
npm install @sjolystinnovation/app-kit next react react-dom @heroicons/react
```

For an app with sign-in, the admin area, and Markdown:

```sh
npm install @sjolystinnovation/app-kit next react react-dom @heroicons/react next-auth axios sonner zod react-markdown remark-gfm rehype-sanitize
```

The package ships TypeScript source. Add it to `transpilePackages`, or use `defineAppConfig` from
[`next-config`](#sjolystinnovationapp-kitnext-config), which adds it for you:

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@sjolystinnovation/app-kit"],
};

export default nextConfig;
```

The components use Tailwind CSS 4. Import the package's stylesheet after Tailwind:

```css
/* src/app/globals.css */
@import "tailwindcss";
@import "@sjolystinnovation/app-kit/styles.css";
```

## Entry points

| Import | What it holds |
| --- | --- |
| [`@sjolystinnovation/app-kit`](#root-entry-point) | The session config and `requireEnv`. Imports no peer dependency. |
| [`@sjolystinnovation/app-kit/next-config`](#sjolystinnovationapp-kitnext-config) | The shared `next.config.ts` with the security headers. |
| [`@sjolystinnovation/app-kit/auth`](#sjolystinnovationapp-kitauth) | The next-auth options for email and password sign-in against the API. Server only. |
| [`@sjolystinnovation/app-kit/next-auth`](#sjolystinnovationapp-kitnext-auth) | Type declarations for the fields the auth options add to the session and the token. |
| [`@sjolystinnovation/app-kit/session`](#sjolystinnovationapp-kitsession) | Session error codes and the re-sign-in prompt flag. Safe on the server. |
| [`@sjolystinnovation/app-kit/session/react`](#sjolystinnovationapp-kitsessionreact) | The session provider, gates, expiry guard, sign-in form, and login page. |
| [`@sjolystinnovation/app-kit/api`](#sjolystinnovationapp-kitapi) | The axios clients, error messages, field errors, and services for the API's endpoints. |
| [`@sjolystinnovation/app-kit/company`](#sjolystinnovationapp-kitcompany) | `mergeCompanyInfo`, `formatOrgNumber`, `brregUrl`, and the `CompanyInfo` type. Imports no peer dependency. |
| [`@sjolystinnovation/app-kit/server`](#sjolystinnovationapp-kitserver) | Cached public GETs and the revalidate route. Server only. |
| [`@sjolystinnovation/app-kit/forms`](#sjolystinnovationapp-kitforms) | `useFormDraft`, which keeps form values in `localStorage`. |
| [`@sjolystinnovation/app-kit/toast`](#sjolystinnovationapp-kittoast) | sonner's `toast`, quiet on errors while the re-sign-in prompt is open. |
| [`@sjolystinnovation/app-kit/validation`](#sjolystinnovationapp-kitvalidation) | The password schema, zod field errors, and the Norwegian mobile number check. |
| [`@sjolystinnovation/app-kit/ui`](#sjolystinnovationapp-kitui) | Form controls, alerts, a confirm dialog, content images, error pages, and the password reset flow. |
| [`@sjolystinnovation/app-kit/admin`](#sjolystinnovationapp-kitadmin) | The admin frame, company settings, users, legal pages editor, stats chart, and email stats panel. |
| [`@sjolystinnovation/app-kit/admin/legal`](#legalpageseditor-and-localetabs) | `LegalPagesEditor` and its strings, for an app that uses only the editor. |
| [`@sjolystinnovation/app-kit/branding`](#sjolystinnovationapp-kitbranding) | The uploaded logo and favicon: provider, hook, and admin form. |
| [`@sjolystinnovation/app-kit/branding/server`](#sjolystinnovationapp-kitbrandingserver) | The `app/icon.ts` response for the uploaded favicon. Server only. |
| [`@sjolystinnovation/app-kit/markdown`](#sjolystinnovationapp-kitmarkdown) | Sanitized Markdown rendering. |
| [`@sjolystinnovation/app-kit/legal`](#sjolystinnovationapp-kitlegal) | The legal page view, the `LegalPage` type, and the default legal page keys. Needs neither axios nor next-auth. |
| [`@sjolystinnovation/app-kit/sections`](#sjolystinnovationapp-kitsections) | Page sections with a renderer registry and an editor registry. |
| [`@sjolystinnovation/app-kit/seo`](#sjolystinnovationapp-kitseo) | Canonical URLs, metadata, sitemaps, `robots.txt`, and structured data. |
| [`@sjolystinnovation/app-kit/seo/og`](#sjolystinnovationapp-kitseoog) | The default Open Graph share image. |
| [`@sjolystinnovation/app-kit/payments`](#sjolystinnovationapp-kitpayments) | The page a user returns to from a payment provider, and the kroner and øre helpers. |
| [`@sjolystinnovation/app-kit/consent`](#sjolystinnovationapp-kitconsent) | The consent banner, the consent store, and the Meta Pixel, TikTok Pixel and Google Analytics loaded only after consent. |
| [`@sjolystinnovation/app-kit/locales/nb`](#sjolystinnovationapp-kitlocalesnb) | Norwegian (bokmål) text for every component that takes `strings`. Imports no peer dependency. |
| [`@sjolystinnovation/app-kit/testing`](#sjolystinnovationapp-kittesting) | vitest doubles for next-auth, next/navigation, and sonner. |
| [`@sjolystinnovation/app-kit/styles.css`](#theming) | The theme variables and styles the components use. |

Most components export their props type as `<Component>Props`. Every `strings` prop has a
`<Component>Strings` type and a `default<Component>Strings` constant with the English text.
`strings` takes `TextOverrides<T>` from `ui`: each key is optional, and a missing or `undefined` key
shows the English default. [`locales/nb`](#sjolystinnovationapp-kitlocalesnb) has the Norwegian
text for every one.

## Root entry point

`@sjolystinnovation/app-kit` holds `defineSessionConfig`, `requireEnv`, and the `SessionConfig`
type. It imports no peer dependency, so it works in browser code, server code, and
`next.config.ts`.

Declare the values that differ between apps once, then pass that config wherever you need it:

```ts
// src/lib/session.ts
import { defineSessionConfig } from "@sjolystinnovation/app-kit";

export const sessionConfig = defineSessionConfig({
  jwtSecretEnvVar: "API_JWT_SECRET",
  loginRoute: "/en/login",
  draftStoragePrefix: "example",
});
```

| Property | Type | Description |
| --- | --- | --- |
| `jwtSecretEnvVar` | `string` | The name of the environment variable that holds the API JWT secret, such as `API_JWT_SECRET`. |
| `loginRoute` | `string` | Where an expired session sends the browser, such as `/en/login` or `/login`. |
| `draftStoragePrefix` | `string` | The bare name for the `localStorage` keys that hold form drafts, such as `example`. Drafts are stored under `example:draft:<owner>:<scope>`. |

`defineSessionConfig(config)` returns the config unchanged, so TypeScript checks its shape where it
is declared. It throws when `draftStoragePrefix` is empty or contains a colon.

`requireEnv(name, value)` returns `value`, or throws `Missing <name>.` when it is unset or empty.
Pass the value read in place, such as `process.env.NEXT_PUBLIC_API_URL`, so Next.js can inline a
public variable at build time.

## `@sjolystinnovation/app-kit/next-config`

The config every app shares, for `next.config.ts`. It imports nothing but Next's types, so Next
loads it with no build step.

`defineAppConfig(options, extra?)` gives the standalone build, app-kit in `transpilePackages`, no
`X-Powered-By`, an `expireTime` of a year, image qualities 75 and 100, the incremental cache
in memory, and the security headers on every page. It merges `extra` over that config. It combines
`transpilePackages`, `images`, `experimental`, `headers`, and `rewrites` instead of replacing them.

```ts
// next.config.ts
import { defineAppConfig } from "@sjolystinnovation/app-kit/next-config";

export default defineAppConfig({
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  dev: process.env.NODE_ENV !== "production",
  contentImages: true,
});
```

| Option | Type | Description |
| --- | --- | --- |
| `apiUrl` | `string \| undefined` | The API URL. Its origin is allowed in `connect-src`. |
| `dev` | `boolean` | Whether this is a development build. Development builds also allow `'unsafe-eval'`, which hot reload needs. |
| `websocket` | `boolean` | Whether to allow `ws:` and `wss:` to the API origin, for SignalR. |
| `imgFromApi` | `boolean` | Whether to allow images from the API origin. Not needed with `contentImages`. |
| `contentImages` | `boolean` | Whether to proxy `/content-images/*` to the API's `/content-images/*`, so the browser never contacts the API host. |
| `scriptSrc`, `connectSrc`, `imgSrc` | `string[]` | Extra sources for those directives. |
| `frameSrc`, `objectSrc` | `string[]` | Sources for those directives. Both default to `'none'`. |
| `formAction` | `string[]` | Extra sources for `form-action`, after `'self'`. |
| `pathHeaders` | `{ source, headers }[]` | Headers for particular paths, such as a file download. They come after the page headers and replace a page header of the same name. Every path keeps the rest. |
| `permissionsPolicy` | `string` | Replaces `camera=(), microphone=(), geolocation=()`. |
| `expireTime` | `number` | The seconds a cached page may be served after it was last generated. Defaults to a year, Next's default. |
| `isrFlushToDisk` | `boolean` | Whether to write revalidated pages to disk. Defaults to `false`, for a read-only root filesystem. |

Until a page reaches its `expireTime`, Next serves the cached copy at once and regenerates it in the
background when it is stale. If the regeneration fails, for example because the API is down, Next
keeps the last good copy and tries again on a later request. Once the page is past its
`expireTime`, Next regenerates it while the visitor waits, and a page whose `publicGet` throws then
answers 500. The long default keeps legal pages, the sitemap, and other pages with few visitors up
through an API outage. A page that was never generated still answers 500 while the API is down,
rather than being cached empty. Set a shorter `expireTime` only if a page must never be served more
than that old, and accept the 500.

Scripts allow `'unsafe-inline'`, since a nonce would make every statically rendered page dynamic.
The package also exports the `AppConfigOptions` and `CspOptions` types.

## `@sjolystinnovation/app-kit/auth`

Server only. `createAuthOptions(config, settings)` builds the next-auth options for an app that
signs in against the API with email and password.

```ts
// src/lib/authOptions.ts
import { requireEnv } from "@sjolystinnovation/app-kit";
import { createAuthOptions } from "@sjolystinnovation/app-kit/auth";
import { sessionConfig } from "@/lib/session";

export const authOptions = createAuthOptions(sessionConfig, {
  apiUrl: requireEnv("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
  env: process.env,
});
```

```ts
// src/app/api/auth/[...nextauth]/route.ts
import NextAuth from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
```

| Setting | Type | Description |
| --- | --- | --- |
| `apiUrl` | `string` | The base URL of the API. Sign-in posts to `/auth/login`, refresh to `/auth/refresh-token`, and sign-out to `/auth/logout` under it. An empty value throws. |
| `env` | `Record<string, string \| undefined>` | The server environment, usually `process.env`. It supplies the secret that `jwtSecretEnvVar` names. |
| `http` | `AxiosInstance` | The client for sign-in and refresh, with its own base URL. Use it in place of `apiUrl`, for tests. |
| `externalSignIn` | `boolean` | Adds a second provider with the id `external`. Off by default. |

next-auth reads `NEXTAUTH_SECRET` itself and refuses to run in production without it.

What the options do:

- **Sign-in** posts `{ email, password }` and expects `{ token, refreshToken }`. It verifies the
  access token with the API JWT secret and allows 60 seconds of clock difference between the server
  and the API. Its `sub`, `unique_name`, and `role` claims become the user's `id`, `name`, and
  `roles`. The log gets the status, error code, and message, never the request. If sign-in fails,
  next-auth's `error` holds one of these:
  - `SIGN_IN_ERRORS.unavailable` when the API does not answer, or a gateway returns 502, 503, or
    504.
  - `SIGN_IN_ERRORS.lockedOut` when the API answers with the code `lockedOut`, after too many failed
    sign-ins. The API gives it whether the password was right or wrong.
  - `SIGN_IN_ERRORS.invalidCredentials` for every other failure, including an unreadable token and
    an answer without both tokens.
- **External sign-in:** with `externalSignIn: true` the options also hold a provider with the id
  `external`. Call `signIn("external", { provider, code, codeVerifier, redirectUri, redirect: false })`.
  It posts `{ code, codeVerifier, redirectUri }` to `/auth/external/{provider}` and expects the same
  `{ token, refreshToken }` answer as the password sign-in. The provider name must be lowercase
  letters, digits, and hyphens, at most 32 characters, or the sign-in fails without a request. If it
  fails, next-auth's `error` holds one of these:
  - `SIGN_IN_ERRORS.unavailable` and `SIGN_IN_ERRORS.lockedOut`, as for the password sign-in.
  - `SIGN_IN_ERRORS.notAllowed` when the API answers with the code `notAllowed`.
  - `SIGN_IN_ERRORS.externalFailed` for every other failure, such as `unknownProvider`,
    `externalSignInFailed`, `emailUnavailable`, `emailTaken`, or `inactiveAccount`.
- **Sign-up state:** for an API that opted in to sign-up, the login and refresh answers also hold
  `emailVerified` and `pendingConsents`. The session keeps both from each answer, so a change shows
  at the next refresh. A failed refresh keeps the last state until a later one answers. An API
  without sign-up sends neither, and the session leaves them out.
- **Refresh** runs ahead of expiry: five minutes before it, or a quarter of the token's lifetime
  before it when that is shorter. The options never schedule it sooner than 30 seconds out, so a
  token that lives under 30 seconds gets its refresh after it expires. Parallel reads of one session
  in one server process share a single refresh. The options keep its answer for a minute, because
  the API rotates the refresh token on every call.
- **Failures:** a 400 or 401 from the refresh ends the session with `RefreshTokenRejected`. Any
  other failure keeps it and tries again a minute later. A session without a refresh token ends with
  `NoRefreshToken` when its refresh falls due.
- **Cap:** the session ends seven days after sign-in with `AbsoluteSessionExpired`, however recently
  it was refreshed.
- **Session:** it carries `user`, `accessToken`, `error`, and `absoluteExpiresAt`, the end of the
  seven days in milliseconds. With sign-up it also carries `emailVerified` and `pendingConsents`.
- **Sign-in page:** `pages.signIn` is `config.loginRoute`.

Follow two rules so that you never lose a refresh:

- Read the session on the client, through `useSession` or `getSession`. In the App Router,
  `getServerSession(authOptions)` cannot store a cookie in server components, route handlers, or
  server actions. A refresh there replaces the tokens at the API and loses the new ones. The next
  refresh then reuses the old token, and the API revokes every session the user has. On the server,
  read the token with `getToken` from `next-auth/jwt`, which never refreshes.
- Run the app as one server process. Parallel session reads share one refresh only within a
  process. Two replicas can refresh the same token at once, with the same result.

The package also exports the `AuthOptionsSettings` and `SessionUser` types.

## `@sjolystinnovation/app-kit/next-auth`

Type declarations only. They add the fields that `createAuthOptions` sets to next-auth's `Session`
and `JWT` types. Load them once, from one of the app's own `.d.ts` files:

```ts
// src/types/next-auth.d.ts
import "@sjolystinnovation/app-kit/next-auth";
```

The session carries `user` (`id`, `name`, `email`, `roles`), `accessToken`, `error`, and
`absoluteExpiresAt`. The token carries `accessToken`, `refreshToken`, `refreshAt`, `loginAt`,
`user`, and `error`. With sign-up, both also carry `emailVerified` and `pendingConsents`.

## `@sjolystinnovation/app-kit/session`

Decides when a user has to sign in again. It is safe to import from server code, such as the
next-auth callbacks.

- `SIGN_IN_ERRORS` holds the five codes a failed sign-in reports: `InvalidCredentials`,
  `SignInUnavailable`, `LockedOut`, `NotAllowed`, and `ExternalSignInFailed`. Map them to the app's own messages.
- `SESSION_ERRORS` holds the values the jwt callback puts in `token.error` when the session cannot
  be recovered: `AbsoluteSessionExpired`, `RefreshTokenRejected`, and `NoRefreshToken`.
  `SessionError` is their union type.
- `isTerminalSessionError(error)` is true for those three only, so a transient refresh failure
  keeps the session.

```ts
import { SIGN_IN_ERRORS, isTerminalSessionError } from "@sjolystinnovation/app-kit/session";

const signInMessage = (code: string | undefined) =>
  code === SIGN_IN_ERRORS.unavailable ? "The service is down. Try again soon." : "Wrong email or password.";

const mustSignInAgain = (session: { error?: string | undefined } | null) => isTerminalSessionError(session?.error);
```

The re-sign-in prompt is a flag outside React, so an axios interceptor can raise it:

| Function | Description |
| --- | --- |
| `openSessionPrompt()` | Asks the user to sign in again without leaving the page. |
| `closeSessionPrompt()` | Hides the prompt. Call it when the component that shows the prompt unmounts, or the flag stays open and the gate never redirects. |
| `getSessionPromptOpen()` | Whether the prompt is showing. |

`getSession` returns null when there is no session, and also when its request fails, such as while a
phone wakes and its network is not back yet. Ask the server before treating null as a sign-out:

| Function | Description |
| --- | --- |
| `readServerSession(basePath?)` | Reads next-auth's session endpoint. Resolves to `present`, `gone`, or `unknown` when there was no usable answer. Callers at the same time share one request. |
| `sessionGone(basePath?)` | True only when the server answers with no session. Use it before opening the prompt on a null session. |

`basePath` is next-auth's base path and defaults to `DEFAULT_AUTH_BASE_PATH`, `/api/auth`.

Copies of the package installed side by side share the one flag, as long as their releases use the
same prompt state format. A release that changes the format says so in its changelog. An app's own
copy of these functions does not share the flag, so import them from this package in the
interceptor, the prompt, and every gate.

## `@sjolystinnovation/app-kit/session/react`

The client side of the session. The gates and the guard read `session.error`. `SessionExpiryGuard`
also reads `session.absoluteExpiresAt` for its countdown, `session.user.id` to keep the page with
the user who opened it, and `session.user.email` to fill in the prompt. `createAuthOptions` sets all
of these. Load their types from [`next-auth`](#sjolystinnovationapp-kitnext-auth).

A typical layout for the signed-in part of an app:

```tsx
// src/app/(protected)/layout.tsx
"use client";
import type { ReactNode } from "react";
import { AppSessionProvider, ProtectedGate, SessionExpiryGuard } from "@sjolystinnovation/app-kit/session/react";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <AppSessionProvider>
      <SessionExpiryGuard loginHref="/login" />
      <ProtectedGate loginHref="/login" fallback={<p>Loading…</p>}>
        {children}
      </ProtectedGate>
    </AppSessionProvider>
  );
}
```

### `AppSessionProvider`

next-auth's `SessionProvider`, reading the session again every four minutes. Each read lets the jwt
callback renew the access token before it expires, so an open tab does not find a dead session on
the next save. It also keeps what `useSession` reports in this tab up to date. next-auth polls only
once a session exists.

| Prop | Type | Description |
| --- | --- | --- |
| `refetchInterval` | `number` | The seconds between reads. Defaults to 240. Keep it under five minutes, the time before expiry when a refresh falls due. |
| `basePath` | `string` | next-auth's base path. Defaults to `/api/auth`. The gates use it to ask the server about the session. |

### `ProtectedGate`

Wraps the protected part of the app. It reads `useSession`, so it needs a `SessionProvider` above
it. It sends a signed-out visitor, or a session dead on arrival, to `loginHref`. It never redirects
while the re-sign-in prompt is open, and never on a signed-out status the server has not confirmed.

A page that rendered on a healthy session stays rendered, so an open form keeps its values:

- when the session gets a terminal error
- while the session is read again
- while the prompt recovers it
- while it reads as signed out but the server has not confirmed it

next-auth's provider reports signed out when its own session read fails, such as while a phone wakes
or when the app starts with no network, and then stops reading. So the gate asks the server first.
It asks again every 15 seconds while the page is visible, when the tab becomes visible, and when the
browser comes back online. If the server still has the session, the gate makes the provider read it
again. If the server confirms the session is gone, the gate redirects. A page that never rendered
shows `fallback` while it waits.

A session the server confirms signed out, with no prompt open, blanks the page. A page the user
opens on a dead session does not render. `RoleGate` and `AdminShell` make the same decision, so none of them blanks
a page that another one kept.

| Prop | Type | Description |
| --- | --- | --- |
| `loginHref` | `string` | Where the redirect goes. An app with a locale in the path builds it for the current locale. |
| `fallback` | `ReactNode` | What shows while the page may not render yet. Defaults to nothing. |

### `useSessionGate`

The decision `ProtectedGate` and `RoleGate` make, for a page that picks its own content by session.
`mayRender` says whether a protected page may render. `checking` is true while a signed-out status
waits for the server to confirm it. `recovering` is true while a page that was usable is kept,
because the prompt is open or the server is being asked. A page that shows signed-out content on
`status === "unauthenticated"` should wait while `checking` is true, or a failed session read
swaps the page out.

### `RoleGate`

Renders its children only for a user with `role`. Place it inside `ProtectedGate`. While the
re-sign-in prompt recovers a signed-out session, there is no user and so no roles. The page stays
up only on the path where the session last had the role.

```tsx
<RoleGate role="Admin" fallback={<p>Loading…</p>} denied={<p>You do not have access.</p>}>
  {children}
</RoleGate>
```

| Prop | Type | Description |
| --- | --- | --- |
| `role` | `string` | The role the page needs, as it appears in `session.user.roles`. |
| `fallback` | `ReactNode` | What shows while the session or its roles are not known yet. Defaults to nothing. |
| `denied` | `ReactNode` | What a signed-in user without the role sees. Give this or `deniedHref`. |
| `deniedHref` | `string` | Where a signed-in user without the role goes instead. |

### `SessionExpiryGuard`

Render it once, inside the `SessionProvider`. It shows:

- a banner in the last 30 minutes before `session.absoluteExpiresAt`, with the minutes left. That is
  seven days after sign-in with `createAuthOptions`.
- a banner when the session is dead
- the re-sign-in prompt, a dialog with `CredentialsForm`, when a request or the banner opens it

A sign-in in the prompt keeps the page and its form. If someone signs in to the prompt as a
different user, the guard signs them out and sends them to `loginHref`, so the prompt never hands
the page to another user.

```tsx
<SessionExpiryGuard loginHref="/login" onRestored={() => toast.success("You are signed in again.")} />
```

| Prop | Type | Description |
| --- | --- | --- |
| `loginHref` | `string` | Where the guard sends a different user after it signs them out. |
| `onRestored` | `() => void` | Runs after the prompt signs the user back in, such as to show a toast. |
| `strings` | `TextOverrides<SessionExpiryGuardStrings>` | The guard's text. `{minutes}` in `expiringSoon` becomes the minutes left. |
| `formStrings` | `TextOverrides<CredentialsFormStrings>` | The text of the form in the prompt. |
| `position` | `"top" \| "bottom"` | The screen edge the banner sits on. The default is `"bottom"`. Use `"top"` when a bar fixed to the bottom would hide it. The top banner covers a sticky navbar while it shows. |

### `CredentialsForm`

Email and password sign-in through next-auth's credentials provider, with `redirect: false`, so the
page stays where it is. Use it on the login page and in the prompt.

```tsx
<CredentialsForm onSignedIn={() => router.push("/")} strings={{ signIn: "Logg inn" }} />
```

| Prop | Type | Description |
| --- | --- | --- |
| `onSignedIn` | `() => void \| Promise<void>` | Runs after next-auth accepts the credentials. If it throws, the form shows `somethingWentWrong`. |
| `initialEmail` | `string` | The email the field starts with. |
| `children` | `ReactNode` | Extra buttons next to the submit button. |
| `strings` | `TextOverrides<CredentialsFormStrings>` | The form's text. |
| `onPendingChange` | `(pending: boolean) => void` | Runs when a sign-in starts and ends, such as to keep a dialog open until it finishes. |

A failed sign-in shows `signInUnavailable` for `SIGN_IN_ERRORS.unavailable`, `lockedOut` for
`SIGN_IN_ERRORS.lockedOut`, and `invalidCredentials` for any other error code. A request that next-auth refuses without an error
code, or one that throws, shows `somethingWentWrong`. The form signs in through
[`signInWithCredentials`](#signinwithcredentials-and-refusedforcsrf), so a sign-in that next-auth
refused for CSRF is sent once more before the form shows `somethingWentWrong`.

### `signInWithCredentials` and `refusedForCsrf`

next-auth gives a new CSRF cookie to each auth request that arrives without one. On a first visit,
a session read that runs while `signIn` fetches its token can replace the cookie that token belongs
to. next-auth then refuses the sign-in and answers with its own sign-in page and `?csrf=true`, but
reports `ok: true`.

`signInWithCredentials(credentials)` calls `signIn("credentials", { ...credentials, redirect: false })`
and returns its result. When next-auth refused the sign-in for CSRF, it calls `signIn` once more,
which fetches a token for the cookie now set. next-auth checks the token before it calls
`authorize`, so the API sees the credentials only once. A second refusal is returned as it is.

`refusedForCsrf(url)` tells whether a result's `url` is that refusal. Check it on the result, since
next-auth reports the refusal as a success.

```tsx
const result = await signInWithCredentials({ email, password });
if (result?.error || !result?.ok || refusedForCsrf(result.url)) {
  router.push("/login");
  return;
}
```

### `LoginPage`

The sign-in page: a title, `CredentialsForm`, a link to reset the password, and a sign-up link when
the app has sign-up. A sign-in goes to `redirectTo` and refreshes the page's server data. It uses the
same `auth` theme variables as `ResetPasswordFlow`.

```tsx
<LoginPage redirectTo="/admin" resetHref="/reset-password" strings={{ title: "Logg inn" }} formStrings={{ signIn: "Logg inn" }} />
```

| Prop | Type | Description |
| --- | --- | --- |
| `redirectTo` | `string` | Where a signed-in user goes. |
| `resetHref` | `string` | The password reset page. |
| `registerHref` | `string` | The sign-up page. Without it there is no register link. |
| `strings` | `TextOverrides<LoginPageStrings>` | The page's text: `title`, `forgotPassword`, `registerPrompt`, and `register`. Set `registerPrompt` to `null` to leave it out. |
| `formStrings` | `TextOverrides<CredentialsFormStrings>` | The form's text. |
| `className` | `string` | Replaces the outer `max-w-md mx-auto px-4 py-16`. |
| `onSignedIn` | `() => void` | Runs once after a successful sign-in, before the redirect. It gets no user data. Apps use it, for example, to send a sign-in event to analytics. It does not run for wrong credentials, a locked login, a stale CSRF token or any other failed result. If it throws, the sign-in still goes ahead. |

### `ExternalSignInButton`, `ExternalSignInCallback` and `startExternalSignIn`

Sign-in through an OAuth provider such as GitHub. The API must have the provider set up, and
`createAuthOptions` must be called with `externalSignIn: true`. The button calls
`startExternalSignIn`. It keeps a random `state` and a PKCE verifier in `sessionStorage`, then sends
the user to the provider. The provider sends the user back to the callback page. The page checks the
`state`, removes the stored entry so a reload cannot use it again, and signs in through the
`external` provider. It then goes to the stored `returnTo`, or to `redirectTo` when `returnTo` is
missing or does not resolve to a path on this site.

```tsx
// The sign-in page
<ExternalSignInButton
  provider="github"
  authorizeUrl={GITHUB_AUTHORIZE_URL}
  clientId={process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID!}
  callbackPath="/login/callback"
  strings={{ signIn: "Sign in with GitHub" }}
/>

// src/app/login/callback/page.tsx
<ExternalSignInCallback redirectTo="/admin" loginHref="/login" />
```

Register the callback address, such as `https://example.com/login/callback`, with the provider.

| Prop | Type | Description |
| --- | --- | --- |
| `provider` | `string` | The provider's name at the API, such as `github`. Button only. |
| `authorizeUrl` | `string` | The provider's authorize address. `GITHUB_AUTHORIZE_URL` is GitHub's. Button only. |
| `clientId` | `string` | The OAuth client id. It is public. Button only. |
| `callbackPath` | `string` | The path of the callback page. Button only. |
| `returnTo` | `string` | Where the user goes after signing in. Button only. |
| `redirectTo` | `string` | Where a signed-in user goes without a `returnTo`. Callback only. |
| `loginHref` | `string` | The sign-in page, for the link to try again. Callback only. |
| `strings` | `TextOverrides<ExternalSignInStrings>` | The text: `signIn`, `signingIn`, `notAllowed`, `failed`, `lockedOut`, `unavailable`, `expired`, and `tryAgain`. Use `nbExternalSignInStrings` for Norwegian. |

`startExternalSignIn({ provider, authorizeUrl, clientId, callbackPath, returnTo })` does the same
without the button, such as from your own control.

## `@sjolystinnovation/app-kit/api`

The browser side of the API: the axios clients, error messages, field errors, and services for the
endpoints that the SjolystInnovation.AppKit .NET packages map.

### `createApiClient` and `createPublicClient`

`createApiClient(baseURL, options?)` returns an axios instance for the signed-in API, for code that
runs in the browser. It reads the session through next-auth's `getSession`, which has no cookies to
read on the server. An empty `baseURL` throws. Each request carries the session's access token. When
the session has a terminal error, or the server confirms it is gone, a 401 opens the re-sign-in
prompt. A session read that fails does not. It does not sign the user out, so the page keeps its
state. The error still rejects as usual. `options.authBasePath` is next-auth's base path, for the
check with the server. It defaults to `/api/auth`.

`createPublicClient(baseURL)` is the same without the session, for the API's anonymous endpoints. An
empty `baseURL` throws, and requests only go to `baseURL`.

### `request`

`request(call, fallback, statusMessages?)` runs a call and returns its `data`. A failure becomes an
`Error` with the message that `formatApiError` gives it. When the API answers with a validation
problem, the error also keeps its per-field messages and their codes for `apiFieldErrors` and for
the field errors of the shared forms. When the API answers with a code for the whole call, such as
`{ "message": "...", "code": "invalidResetCode" }`, the error keeps the code for `apiErrorCode`. For
a `termsChanged` conflict it also keeps the document for `termsChangedDocument`. It keeps nothing
else from the response. A canceled call rethrows the cancel unchanged.

```ts
import { requireEnv } from "@sjolystinnovation/app-kit";
import { createApiClient, request } from "@sjolystinnovation/app-kit/api";

const api = createApiClient(requireEnv("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL));

export const getRecipe = (id: number) => request(() => api.get<Recipe>(`/recipes/${id}`), "Could not load the recipe.");
```

### `formatApiError`

`formatApiError(error, fallback, statusMessages?)` turns a failed request into one line a user can
read.

On a 4xx response, it uses the first of these:

1. The body's own message: a text body, such as the one `BadRequest("...")` sends from ASP.NET Core,
   or `message`, the first validation error, or `detail` from a JSON body.
2. The entry in `statusMessages` for the status.
3. `fallback`.

On a 5xx response, the entry in `statusMessages` comes first, then the body, then `fallback`. A 5xx
body can come from a proxy, such as "Bad Gateway", so the caller's own words win when it has them.

The function never shows a problem details `title`. ASP.NET Core fills it with generic text, such as
"Bad Request" or "An error occurred while processing your request.", which says less than
`fallback`.

A few more rules:

- Key `0` in `statusMessages` covers a request that got no response, because of a dropped
  connection or a timeout.
- Only text on a single line counts as a message.
- The function never shows Axios's own message, such as "Request failed with status code 500".
- A canceled request gives `fallback`.
- Any other `Error` gives its own message.
- The function does not read a body requested as an `arraybuffer` or a `blob`, as for a file
  download. A failed download gets `statusMessages` or `fallback`.

```ts
import { formatApiError } from "@sjolystinnovation/app-kit/api";

try {
  await api.post("/users", form);
} catch (error) {
  setError(formatApiError(error, "Could not create the user.", { 409: "That email is taken." }));
}
```

### `apiFieldErrors`

`apiFieldErrors(error)` reads the per-field messages of an ASP.NET validation problem from a failed
call, its body, or the `Error` that `request` and the services throw. It keys them in camelCase to
match the form: `{ errors: { OrgNumber: ["..."] } }` becomes `{ orgNumber: ["..."] }`. It returns
`null` when there are none, so the form falls back to one message.

```ts
try {
  await SettingsService.update(settings);
} catch (err) {
  setFieldErrors(apiFieldErrors(err) ?? {});
  toast.error(err instanceof Error ? err.message : "Could not save.");
}
```

### `apiFieldErrorDetails` and the field error texts

`apiFieldErrorDetails(error)` reads the same field errors as `apiFieldErrors`, each with its `code`
and `limit` from the problem's `codes` and `limits` extensions. The `ApiFieldError` type describes
one. `fieldErrorText(error, validation)` gives the text from `validation` for the error's code, with
`{max}` filled in from the limit, and the API's message when `validation` has no text for the code.
`fieldErrorTexts(error, validation)` does that for every field of a failed call, keyed like
`apiFieldErrors`, and answers `{}` when there are none. `errorText(error, errors, fallback)` does it
for a failure that is not about one field, using its `apiErrorCode`. The forms in this package use
them for their `strings`, so a form that posts to the app's own API can show the same texts.

```ts
const validation = { required: "Du må fylle ut {felt}.", tooLong: "Bruk {max} eller færre tegn." };

try {
  await api.post("/things", form);
} catch (err) {
  setFieldErrors(fieldErrorTexts(err, validation));
  toast.error(errorText(err, { lockedOut: "Kontoen er låst." }, "Noe gikk galt."));
}
```

### `apiErrorCode`

`apiErrorCode(error)` reads the code of a failure that is not about one field, from a failed call,
its body, or the `Error` that `request` and the services throw. It answers `undefined` when there is
none, and never takes axios's own code, such as `ERR_NETWORK`. Use it to show the app's own text for
a code and the API's message for any other failure. The components in this package do that through
their `strings`.

```ts
try {
  await UserService.deleteAccount();
} catch (err) {
  const own = { lastAdmin: "Gi administratorrollen til noen andre først." };
  const code = apiErrorCode(err);
  toast.error(code && Object.hasOwn(own, code) ? own[code as keyof typeof own] : formatApiError(err, "Kunne ikke slette kontoen."));
}
```

### Services

The services call the endpoints that the SjolystInnovation.AppKit .NET packages map, so you do not
write them in the app. `api` is a `createApiClient` instance, and `publicApi` is a
`createPublicClient` one. A failure throws an `Error` with the API's message, or with the service's
own English fallback. The error keeps the field errors for `apiFieldErrors` and the code for
`apiErrorCode`. `onSaved` runs after a save succeeds, such as
`() => revalidateTarget("branding")`, with the `revalidate` that
[`defineRevalidateTargets`](#definerevalidatetargets) returns.

| Factory | Methods | .NET package |
| --- | --- | --- |
| `createUserService(api, publicApi)` | `requestPasswordReset`, `resetPassword`, and for the signed-in user `getProfile`, `updateProfile`, `changePassword`, `exportData`, and `deleteAccount` | Auth |
| `createSignUpService(api, publicApi)` | `register`, and for the signed-in user `verifyEmail({ code })`, `resendVerification`, and `acceptTerms({ termsVersion, document?, locale? })`. See [Sign-up](#sign-up). | Auth |
| `createAdminUsersService(api)` | `getUsers(includeDeleted?)`, `roles`, `addRole`, `removeRole`, `deleteUser`, and `invite({ email, firstName, lastName, role })` | Auth |
| `createSettingsService(api, { onSaved? })` | `get` and `update` | SiteSettings |
| `createBrandingService(api, publicApi, { onSaved? })` | `get`, which answers `{}` when the API cannot be read, and `update(form)` | SiteSettings |
| `createLegalService(api, publicApi, { keys?, onSaved? })` | `keys`, `get(key, locale)`, which answers `null` for a missing page, `listAll`, `save({ key, locale, title, bodyMarkdown })`, `listRevisions(key, locale)`, and `getRevision(key, locale, id)` | SiteSettings |
| `createEmailStatsService(api)` | `get(days?)`, the email stats for the last `days` days, 30 by default | Email |

`roles` gives the roles an admin may give, from `GET /users/roles`, in the order the API configures
them.

The legal pages follow the API's model. `MapAppKitLegalPages` has a `Keys` option that defaults to
`terms`, `privacy`, and `cookies`. `createLegalService` takes the same keys as `keys`, with the same
default, `LEGAL_PAGE_KEYS`. The key type of `get`, `save`, and `LegalPage` comes from them, and the
service's `keys` feeds [`LegalPagesEditor`](#legalpageseditor-and-localetabs) and `legalEntries`:

```ts
// The API maps the same keys: app.MapAppKitLegalPages<AppDbContext>(o => o.Keys = ["terms", "privacy", "refunds"]);
export default createLegalService(api, publicApi, { keys: ["terms", "privacy", "refunds"], onSaved });
```

```ts
// src/services/userService.ts
import { requireEnv } from "@sjolystinnovation/app-kit";
import { createApiClient, createPublicClient, createUserService } from "@sjolystinnovation/app-kit/api";

const apiUrl = requireEnv("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL);

export default createUserService(createApiClient(apiUrl), createPublicClient(apiUrl));
```

The package also exports the response types `UserProfile`, `AdminUser`, `SiteSettings`,
`LegalPage`, `LegalPageRevisionSummary`, `LegalPageRevision`, and `EmailStats`, the `OnSaved` callback type, and the `LegalServiceOptions` type.

### Sign-up

`createSignUpService(api, publicApi)` calls the opt-in sign-up of SjolystInnovation.AppKit.Auth.
`register` goes through `publicApi`. `verifyEmail`, `resendVerification`, and `acceptTerms` go
through `api` for the signed-in user. The first three answer the API's `{ message }`, and
`acceptTerms` answers nothing.

A person accepts each document in the version they read. Fetch the pages with `createLegalService`
and send back each page's `version`, in the same `locale`. The terms go in `termsAccepted` and
`termsVersion`. Each further document the API lists, such as `privacy`, goes in `documents`:

```ts
import { apiErrorCode, fieldErrorTexts, termsChangedDocument } from "@sjolystinnovation/app-kit/api";
import LegalService from "@/services/legalService";
import SignUpService from "@/services/signUpService";

const [terms, privacy] = await Promise.all([LegalService.get("terms", "en"), LegalService.get("privacy", "en")]);

try {
  await SignUpService.register({
    email,
    password,
    ageConfirmed: true,
    termsAccepted: true,
    termsVersion: terms!.version,
    documents: { privacy: privacy!.version },
    locale: "en",
  });
  // The API answers the same for a new and a taken address. Tell the person to check their email.
} catch (err) {
  if (apiErrorCode(err) === "termsChanged") {
    // Undefined means the terms changed. Otherwise it names the document, such as "privacy".
    showAgain(termsChangedDocument(err) ?? "terms");
  } else {
    setFieldErrors(fieldErrorTexts(err, validation));
  }
}
```

The API checks every field, the user name rules included, so show its field errors. The keys follow
`apiFieldErrors`. A document left out is `termsNotAccepted` on `documents.privacy`, and a user name
the API refuses is on `userName`, such as `tooShort` or `tooLong` with its limit, or `userNameTaken`.
The limit fills `{max}` in the app's text for either code, as in
`{ tooShort: "Use at least {max} characters.", tooLong: "Use {max} characters or fewer." }`.

The session tells the app what the person still has to do:

- `session.emailVerified` is false until the email is confirmed. Gate the features that need it.
  `verifyEmail` ends every session at the API, so after it the person signs in again.
- `session.pendingConsents` lists each document to accept again. Fetch each page in the app's
  locale, show it, and send back the `version` of the page the person read:

```ts
const { data: session } = useSession();
const [accepted, setAccepted] = useState<string[]>([]);
const pending = (session?.pendingConsents ?? []).filter(({ document }) => !accepted.includes(document));

// `page` is the one the person read, from LegalService.get(document, locale).
async function accept(page: LegalPage) {
  await SignUpService.acceptTerms({ document: page.key, termsVersion: page.version, locale: page.locale });
  setAccepted(done => [...done, page.key]);
}
```

The API takes the acceptance at once, but the session shows it only at the next refresh. Until then,
hide what the person accepted, as `accepted` does above. Accepting the same version again is
harmless, the API stores one more row.

Without `document`, `acceptTerms` accepts the terms. It answers `409 termsChanged` when a newer
version came out in between, and `termsChangedDocument` then gives the document it named. A name the
API does not list is `unknownDocument` on `document`.

A person who signs up without a user name gets a random one from the API, and that becomes
`session.user.name`. Show the first name or the email instead.

The package also exports the `SignUpRequest`, `AcceptTermsRequest`, and `PendingConsent` types.

### `mergeCompanyInfo` and `formatOrgNumber`

`./api` also exports the [`company`](#sjolystinnovationapp-kitcompany) helpers and types, so
existing imports keep working.

### `defineRevalidateTargets`

`defineRevalidateTargets({ locales, targets })` keeps the revalidate targets in one file that the
admin services and the revalidate route both import. `pages` are below each locale segment, and
`root` paths are not. It returns `targets` for fetch tags, `paths` for
[`createRevalidateRoute`](#createrevalidateroute), and `revalidate(target)` for the services'
`onSaved`. `revalidate` posts the target to `/api/revalidate` and never throws. On failure, the
pages' own revalidate window is the fallback.

```ts
// src/lib/cacheTags.ts
import { defineRevalidateTargets } from "@sjolystinnovation/app-kit/api";

export const { targets: REVALIDATE_TARGETS, paths: TARGET_PATHS, revalidate: revalidateTarget } = defineRevalidateTargets({
  locales: ["no", "en"],
  targets: {
    legal: { pages: ["/terms", "/privacy", "/cookies"], root: ["/sitemap.xml"] },
    // Every page renders branding through the layout, so its tag reaches them all.
    branding: {},
  },
});
```

The package also exports the `RevalidateTargetsConfig` and `RevalidateTargetPaths` types.

## `@sjolystinnovation/app-kit/server`

For server components and route handlers only. It imports `next/cache`, `next/constants`, and
`next/server`.

### `createPublicApi`

`createPublicApi(baseUrl, options?)` returns cached GETs against the API's anonymous endpoints:

- `publicGet(path, { tags?, revalidate? })` gives the data, or `null` when the API answers 404. An unreachable or
  failing API throws `PublicApiError`, so a failed fetch is never cached as an empty page in place
  of a working one.
- `publicGetOptional(path, { tags?, revalidate? })` gives `null` on any failure, for data a page can do without.
- `publicGetWithMeta(path, { tags?, revalidate? })` also gives `lastModified`, from the `Last-Modified` header.

Responses stay fresh for 60 seconds unless `options.revalidate` says otherwise. A call can set its own
`revalidate` in seconds, which wins over the instance's. Use `0` for a page that must read live data,
such as a checkout, and `false` to cache without an end. A call that sets none keeps the instance's. An empty `baseUrl`
throws. Each path starts with a single `/`, or the call throws. A path with a `.` or `..` segment,
encoded or not, gives `null` without a request, the same as a 404. Run a slug or other user input
through `encodeURIComponent` before you put it in a path.

```ts
// src/lib/publicApi.ts
import { requireEnv } from "@sjolystinnovation/app-kit";
import { createPublicApi } from "@sjolystinnovation/app-kit/server";

export const { publicGet, publicGetOptional, publicGetWithMeta } = createPublicApi(
  requireEnv("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
);
```

`next build` prerenders the pages that call these, so by default a build fails when the API is down.
Set `nullOnFailureDuringBuild: true` to build those pages empty instead. During the build, an
unreachable API or an error answer gives `null` and logs a warning with the path and status, so the
empty page shows in the build log. ISR fills the page on its first revalidate once the API answers.
At runtime a failure still throws, so a working page is never replaced by an empty one.

```ts
export const { publicGet, publicGetOptional, publicGetWithMeta } = createPublicApi(
  requireEnv("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
  { nullOnFailureDuringBuild: true },
);
```

The package also exports the `PublicApiOptions`, `PublicGetOptions`, and `PublicResponse` types.

### `createRevalidateRoute`

`createRevalidateRoute({ targets, role })` returns a `POST` handler for `app/api/revalidate/route.ts`.
Each target maps to the page paths it purges. A path with a dynamic segment, such as
`/builds/[slug]`, purges every page of that route. The route also purges the target name as a cache
tag, so tag the fetches behind it with the same name.

The handler answers 403 unless the caller has a live session with `role`: signed in within the last
seven days, with no refused refresh, and with an access token that has not expired. It answers 415
unless the caller sends the body as JSON, which the `revalidate` from `defineRevalidateTargets`
does. It answers 400 for a target it does not know.

```ts
// src/app/api/revalidate/route.ts
import { createRevalidateRoute } from "@sjolystinnovation/app-kit/server";
import { TARGET_PATHS } from "@/lib/cacheTags";

export const POST = createRevalidateRoute({ targets: TARGET_PATHS, role: "Admin" });
```

`targets` can also be a plain object, such as
`{ builds: ["/builds", "/builds/[slug]", "/sitemap.xml"] }`. The package also exports the
`RevalidateRouteOptions` type.

## `@sjolystinnovation/app-kit/company`

The company details for public pages, such as a footer or a contact page. The entry imports no
peer dependency, so a static site without axios or next-auth can use it.

`mergeCompanyInfo(data, fallback)` gives the company details: the API's `/company` answer, with the
app's own value for each field it left blank or could not give. Only the fallback's name is
required. The legal name falls back to the name, and VAT to not registered.

`formatOrgNumber({ orgNumber, vatRegistered })` adds ` MVA` once the business is VAT registered, and
gives an empty string without a number.

`brregUrl(orgNumber)` gives the Brønnøysund Register Centre's page for the business, built from the
digits of the org number, so `938 433 240` and `938433240` give the same link. It gives an empty
string when the number has no digits.

```ts
// src/lib/companyInfo.ts
import { brregUrl, formatOrgNumber, mergeCompanyInfo, type CompanyInfo } from "@sjolystinnovation/app-kit/company";

export const getCompanyInfo = async () =>
  mergeCompanyInfo(await publicGetOptional<CompanyInfo>("/company"), { name: "Example AS" });

export const orgLine = (company: CompanyInfo) => formatOrgNumber(company);
export const registerLink = (company: CompanyInfo) => brregUrl(company.orgNumber);
```

The `CompanyInfo` and `CompanyFallback` types describe the two shapes.

## `@sjolystinnovation/app-kit/forms`

`useFormDraft(config, options)` keeps a form's values in `localStorage`, so a sign-out, reload, or
closed tab does not lose them. The hook writes values half a second after the last change, so only
that last half second is at risk.

```tsx
// userId is the signed-in user's id, from wherever the app's session keeps it.
const draft = useFormDraft(sessionConfig, {
  owner: userId,
  scope: recipe ? `recipe:${recipe.id}` : "recipe:new",
  value: form,
});
```

| Option | Type | Description |
| --- | --- | --- |
| `owner` | `string \| undefined` | The signed-in user's id. The hook stores drafts per user, and stores nothing until the id is known. When the session stops reporting an owner, the hook keeps the last known one. |
| `scope` | `string` | The form and the entity it edits, such as `recipe:42`. |
| `value` | `T` | The form's current values. They must survive `JSON.stringify`. |

Mount an edit form once the entity has loaded, with its values already in `value`. The hook treats
the values it first sees under a key as the untouched form, so values that arrive later count as an
edit and overwrite the draft on offer.

It returns a `FormDraft`:

- `pending`, the stored draft. The page offers it to the user and does not apply it. The hook reads
  it when the owner is first known, and again whenever the owner or `scope` changes, so it can
  appear after the form mounts.
- `dismiss()`, to stop offering it.
- `clear()`, to drop the stored draft after a successful save.

The hook stores drafts under `<draftStoragePrefix>:draft:<owner>:<scope>`. It throws when
`draftStoragePrefix` is empty or contains a colon. It does not offer a draft older than 7 days, and
removes that draft when its form next reads it. The options type is `FormDraftOptions`.

## `@sjolystinnovation/app-kit/toast`

sonner's `toast`, except that `toast.error` shows nothing while the re-sign-in prompt is open. The
prompt already says why the request failed. Every other toast passes through, and so do the error
states of `toast.promise`. Render sonner's `Toaster` in the app as usual.

```ts
import { toast } from "@sjolystinnovation/app-kit/toast";

toast.error("Could not save.");
```

## `@sjolystinnovation/app-kit/validation`

### `passwordSchema`

`passwordSchema(strings?)` is a zod schema for a new password, with the rules the APIs enforce
through ASP.NET Identity: at least 8 characters, with a lowercase letter, an uppercase letter, and a
digit. No symbol is needed. Identity counts only ASCII, so the letters are A to Z and the digits 0 to
9. "Å" does not count as uppercase. Identity sets no upper limit. If the app's API sets one, add it
with `.max()`. A failing password gets one issue per rule it breaks, each with its message from
`strings`. Missing messages fall back to `defaultPasswordStrings`, which are English.

```ts
import { passwordSchema } from "@sjolystinnovation/app-kit/validation";

const result = passwordSchema({ uppercase: "Ta med en stor bokstav fra A til Z." }).safeParse(newPassword);
const withLimit = passwordSchema().max(128, "Be at most 128 characters long.");
```

`PASSWORD_MIN_LENGTH` holds the minimum, for hint text. `passwordProblems(password, strings?)` gives
the message of every rule a password breaks, in the same order, without zod. The messages type is
`PasswordStrings`.

### `zodFieldErrors`

`zodFieldErrors(error, options?)` groups a failed parse's issues by the top-level field they belong
to, for showing beside each input. Each field gets its first issue's message, or every message in
order with `all: true`. `message` replaces zod's text, such as with the app's own translations. Its
type is `IssueMessage`. Issues that belong to no field are left out.

```ts
import { zodFieldErrors } from "@sjolystinnovation/app-kit/validation";

const parsed = contactSchema.safeParse(form);
if (!parsed.success) setErrors(zodFieldErrors(parsed.error, { message: issue => issueMessage(issue, dict) }));
```

### `normalizeNoPhone`

`normalizeNoPhone(raw)` turns a Norwegian mobile number into the digits Vipps takes, such as
`4791234567`, or gives `null` when it is not one. It drops spaces, dashes, brackets, and a leading
`+`, and adds `47` to an eight-digit number. It follows `VippsPhoneNumber.TryNormalize` in
SjolystInnovation.AppKit.Vipps, so a form and the API agree on what is valid.

```ts
import { normalizeNoPhone } from "@sjolystinnovation/app-kit/validation";

const msisdn = normalizeNoPhone("+47 912 34 567"); // "4791234567"
```

## `@sjolystinnovation/app-kit/ui`

Form controls, alerts, images, and error pages. The components use Tailwind CSS and take their look
from the [theme variables](#theming).

### `TextInput`

A labeled text field with the same look and props as `PasswordInput`, apart from the show and hide
toggle. It takes the other `<input>` attributes too.

```tsx
<TextInput label="Email" name="email" type="email" required error={errors.email} />
```

### `PasswordInput`

A labeled password field with a button that shows and hides the value. It also takes the other
`<input>` attributes, apart from `type`, which the component switches itself.

```tsx
<PasswordInput label="Password" name="password" required error={errors.password} />
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | | The visible label, tied to the input. |
| `error` | `string` | | The message under the field. It turns the border red, marks the input invalid, and screen readers read it out with the field. |
| `showPasswordLabel` | `string` | `"Show password"` | The toggle's accessible name while the value is hidden. |
| `hidePasswordLabel` | `string` | `"Hide password"` | The toggle's accessible name while the value is visible. |
| `className` | `string` | | Classes for placing the field, such as a margin. They go on the outer element around the label, input, and error. Restyle the field through the theme variables. |

Pass the two toggle labels in the app's language. The defaults are English.

### `TextArea`

A labeled multi-line field with the same look, label, and error handling as `TextInput`. It takes
the other `<textarea>` attributes too, and works controlled or uncontrolled.

```tsx
<TextArea label="Description" name="description" rows={4} maxRows={10} error={errors.description} />
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | | The visible label, tied to the text area. |
| `error` | `string` | | The message under the field, which screen readers read out with it. |
| `autoGrow` | `boolean` | `true` | Whether the box grows with its text from `rows` lines up to `maxRows`, with no resize handle. With `false` it keeps its size and shows the handle. |
| `rows` | `number` | `3` | The lines shown when empty. |
| `maxRows` | `number` | `12` | The most lines an auto-growing box shows before it scrolls. |
| `className` | `string` | | Classes for placing the field, on the outer element. |

### `Toggle`

An on and off switch for a setting that takes effect at once. It takes the other `<button>`
attributes too.

```tsx
<>
  <Toggle label="Email notifications" checked={enabled} onChange={setEnabled} />
  <Toggle aria-label="VAT" checked={vat} onChange={setVat} disabled={saving} />
</>
```

| Prop | Type | Description |
| --- | --- | --- |
| `checked` | `boolean` | Whether the switch is on. |
| `onChange` | `(checked: boolean) => void` | Called with the new state. A callback that ignores it also fits. |
| `label` | `string` | The visible text after the switch. It names the switch, and a click on it flips the switch. |
| `aria-label` | `string` | The switch's name when there is no `label`. One of the two is required. |
| `disabled` | `boolean` | Whether the switch is grayed out and ignores clicks. |
| `className` | `string` | Classes for placing it, on the outer element. |

An `onClick` that calls `event.preventDefault()` stops the change.

### `Alert`

A colored message box.

```tsx
<Alert variant="error">{message}</Alert>
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"error" \| "success" \| "info" \| "warning"` | `"info"` | The color of the box. |
| `role` | `"alert" \| "status" \| "none"` | `"alert"` | A screen reader announces `status` without interrupting, on every change of its text. Use `none` when a separate live region announces the text. |
| `className` | `string` | | Classes for placing the alert, such as a margin. Restyle it through the theme variables. A clashing class wins or loses by the order Tailwind emits them in. |
| `children` | `ReactNode` | | The content. |

### `ConfirmDialog`

A modal confirmation on the native `<dialog>`. The browser traps focus in it, moves focus in when it
opens, closes it on Escape, and gives focus back to the element that opened it. Render it while a
confirmation is pending and unmount it in `onClose`. While `busy`, both buttons are off and Escape
does nothing.

```tsx
{pending && (
  <ConfirmDialog
    title="Cancel the order"
    message="The buyer is refunded."
    confirmLabel="Cancel order"
    busy={busy}
    strings={{ cancel: "Back" }}
    onConfirm={() => void cancelOrder()}
    onClose={() => setPending(false)}
  />
)}
```

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, which names the dialog. |
| `message` | `string` | The text under the heading. |
| `confirmLabel` | `string` | The confirm button's text. Defaults to `strings.confirm`. |
| `busy` | `boolean` | Turns both buttons off and ignores Escape while a request runs. |
| `confirmDisabled` | `boolean` | Turns the confirm button off, for example while a field in the dialog is invalid. |
| `children` | `ReactNode` | Content under the message, such as an amount field. |
| `onConfirm` | `() => void` | Called by the confirm button. |
| `onClose` | `() => void` | Called by the cancel button and when the dialog closes, such as on Escape. |
| `strings` | `TextOverrides<ConfirmDialogStrings>` | `confirm` and `cancel`. |

### `ContentImage`

An uploaded image from the content API, as a plain `<img>` with a `srcset` of the widths the API
serves. It goes through the content images rewrite from `defineAppConfig({ contentImages: true })`,
so the browser never contacts the API host. It works in a server component.

```tsx
<>
  <ContentImage imageId={post.imageId} alt={post.title} sizes="(min-width: 768px) 50vw, 100vw" />
  <ContentImage imageId={hero.imageId} fallbackSrc="/hero.jpg" alt="" sizes="100vw" priority aria-hidden />
</>
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `imageId` | `string \| null` | | The uploaded image's id. `null` or empty shows `fallbackSrc` as it is, with no `srcset`. |
| `alt` | `string` | | The alternative text. Empty for a decorative image. |
| `sizes` | `string` | | The widths the image is shown at. Required, since a browser assumes `100vw` without it. |
| `fallbackSrc` | `string` | | A static path for when there is no uploaded image. With neither, nothing renders. |
| `priority` | `boolean` | `false` | Whether this is the one image visible without scrolling. It loads eagerly, at high priority. |
| `width`, `height` | `number` | | The intrinsic size, to reserve space where the layout fixes no ratio. |
| `base` | `string` | `"/content-images"` | The path the content images rewrite serves. |
| `widths` | `number[]` | `[384, 640, 768, 1024, 1366, 1600]` | The widths in the `srcset`. The default matches the API's default variant widths. |
| `className` | `string` | | Classes on the `<img>`. |

`contentImagePath(id, base?)` and `contentImageSrcSet(id, widths?, base?)` build the same URLs for
other uses, such as a CSS background or an Open Graph image.

### `ErrorState`

What an `error.tsx` shows. It is a client component, as an error boundary has to be. It never shows
the error itself.

```tsx
// src/app/error.tsx
"use client";
import { ErrorState } from "@sjolystinnovation/app-kit/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState reset={reset} homeHref="/" />;
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `reset` | `() => void` | The `reset` that Next passes to `error.tsx`. The try again button calls it. |
| `homeHref` | `string` | Where the front page link goes, such as `/` or `/en`. |
| `strings` | `TextOverrides<ErrorStateStrings>` | `title`, `body`, `tryAgain`, and `home`. |
| `className` | `string` | Classes for placing it, on the outer element. |

### `fillTemplate`

`fillTemplate(text, values)` fills each `{name}` in a dictionary string from `values`, which take
strings or numbers. A placeholder with no value stays as it is, and a value with `$` in it is
inserted as typed.

```ts
import { fillTemplate } from "@sjolystinnovation/app-kit/ui";

fillTemplate("Page {page} of {pages}", { page: 2, pages: 10 }); // "Page 2 of 10"
```

### `NotFoundState`

What a `not-found.tsx` shows: a large code, the message as the page's heading, and a link home. It
works in a server component.

```tsx
<NotFoundState homeHref="/no" strings={{ body: dict.notFound, home: dict.toFrontPage }} />
```

| Prop | Type | Description |
| --- | --- | --- |
| `homeHref` | `string` | Where the home link goes. |
| `strings` | `TextOverrides<NotFoundStateStrings>` | `code`, `body`, and `home`. |
| `className` | `string` | Classes for placing it, on the outer element. |

### `ResetPasswordFlow`

The password reset page in two steps: the email asks for a code, then the code and a new password
set it. Before it sends the password, the flow checks it against the same rules as
`passwordSchema`, without loading zod. An emailed link with the email and code, such as an invite,
opens it on the second step. Its colors and title size come from the `auth` and `button` theme
variables.

```tsx
const params = useSearchParams();

<ResetPasswordFlow
  requestReset={UserService.requestPasswordReset}
  reset={UserService.resetPassword}
  loginHref="/login"
  initialEmail={params.get("email") ?? ""}
  initialCode={params.get("code") ?? ""}
  strings={{ title: "Tilbakestill passord", signInPrompt: null }}
/>;
```

| Prop | Type | Description |
| --- | --- | --- |
| `requestReset` | `(data: { email }) => Promise<unknown>` | Asks the API to email a code. |
| `reset` | `(data: { email, code, newPassword }) => Promise<unknown>` | Sets the password. When it succeeds, the flow shows `strings.done`. |
| `loginHref` | `string` | Where the sign-in links go. |
| `initialEmail`, `initialCode` | `string` | The values from the emailed link. A code opens the second step. |
| `className` | `string` | Replaces the outer `max-w-md mx-auto px-4 py-16`, such as to sit in the app's own card. |
| `strings` | `TextOverrides<ResetPasswordFlowStrings>` | The page's text. The English defaults include an intro, the password rules as `passwordHint`, and a `done` text. Set `signInPrompt`, `intro`, `codeSent`, or `passwordHint` to `null` to leave it out. The hint gives way to the new password's error while one shows, since the default `passwordInvalid` repeats the rules. `done` set to `null` shows the API's message, or only the sign-in link when it sends none. `passwordInvalid` set to `null` lists every broken rule. `validation` and `errors` may name only some codes. |
| `passwordStrings` | `TextOverrides<PasswordStrings>` | The rule messages, in the app's language. |

A password that breaks the rules is marked under the new password field, without a call to the API.
If the API refuses with a validation problem, the flow shows each error under its field. A field
error for a field the step does not show, and any other failure, goes in the message above the form.
The API's codes show in the app's language:

- `strings.validation` holds the field errors: `required`, `invalidEmail`, `passwordTooShort`,
  `passwordRequiresDigit`, `passwordRequiresLower`, `passwordRequiresUpper`, and
  `passwordRequiresNonAlphanumeric`. `{max}` in `passwordTooShort` becomes the API's least number of
  characters.
- `strings.errors` holds the other refusals: `invalidResetCode` and `tooManyResetAttempts`.

A code the app leaves out keeps its English default, which is the API's English message. For an
unknown code, such as `weakPassword` from a password rule the app adds, the flow shows the API's
message. A failure without a message shows `somethingWentWrong`. The types of these objects are
`ResetPasswordValidationStrings` and `ResetPasswordErrorStrings`.

## `@sjolystinnovation/app-kit/admin`

The admin area. The forms report with `toast`, so the app needs sonner and a `Toaster`.

### `AdminShell`

The frame: a title above the page, behind a `RoleGate`. It takes `RoleGate`'s `role`, `fallback`,
and `denied` or `deniedHref`. The overview page is the admin area's menu, so the frame has no tab bar.
Each tab is an `AdminTab`, `{ href, label }`, for the overview or one section. The overview is
`overviewHref`, or else the first tab.

On every page but the overview, a breadcrumb sits above the title: the title as a link back to the
overview, then the label of the page's section with `aria-current="page"`. A section is current on its
own `href` and on the pages below it. When several tabs match, the one with the longest `href` is
current. On a section's pages the heading is the section's label instead of the title. A page
outside every section keeps the title as its heading and shows only the link back. `strings.breadcrumb` names the
breadcrumb for screen readers. Its type is `AdminShellStrings`, and the English default is in
`defaultAdminShellStrings`.

```tsx
// src/app/[locale]/(protected)/admin/layout.tsx
"use client";
import type { ReactNode } from "react";
import { AdminShell } from "@sjolystinnovation/app-kit/admin";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { dict, locale } = useDictionary();
  const tabs = [
    { href: `/${locale}/admin`, label: dict.admin.overview },
    { href: `/${locale}/admin/users`, label: dict.admin.users },
    { href: `/${locale}/admin/legal`, label: dict.admin.legal },
  ];
  return (
    <AdminShell role="Admin" title={dict.admin.title} tabs={tabs} strings={{ breadcrumb: dict.admin.breadcrumb }} deniedHref={`/${locale}`}>
      {children}
    </AdminShell>
  );
}
```

### Field errors in the admin forms

`CompanySettingsForm`, `LegalPagesEditor`, and [`BrandingManager`](#brandingmanager) show an API
validation error under the field it belongs to, and toast the first one. A successful save clears
them. Each form's `strings.validation` holds the text for each error code that
SjolystInnovation.AppKit.SiteSettings sends. `validation` may name only some codes, and a code the
app leaves out keeps its English default. `{max}` in a text becomes the field's limit. For an
unknown code, or an API that sends no codes, the form shows the API's message.

| Form | Codes in `strings.validation` |
| --- | --- |
| `CompanySettingsForm` | `required`, `tooLong`, `invalidEmail`, `orgNumberRequiredForVat`, `invalidOrgNumber`, `invalidPostalCode`, and `placeRequired` |
| `LegalPagesEditor` | `required` and `tooLong` |
| `BrandingManager` | `invalidImage` and `imageTooLarge` |

The types of these objects are `CompanySettingsValidationStrings`, `LegalPagesValidationStrings`, and
`BrandingValidationStrings`.

### `CompanySettingsForm`

The admin form for the business details that the public pages show, saved through
`createSettingsService`. Its children show below the form once the settings have loaded, such as the
`BrandingManager`. `strings` holds every label, hint, and message, English by default. The county and the country
are both optional, each with its own hint. A `strings` object without `addressCountry` and
`addressCountryHint` shows the English ones. An API that does not send `addressCountry` yet gives an
empty field, and a save always sends it as a string.

```tsx
<CompanySettingsForm
  service={SettingsService}
  strings={{
    save: "Lagre",
    validation: { invalidOrgNumber: "Ikke et gyldig organisasjonsnummer.", tooLong: "Maks {max} tegn." },
  }}
>
  <BrandingManager save={BrandingService.update} />
</CompanySettingsForm>
```

| Prop | Type | Description |
| --- | --- | --- |
| `service` | `{ get, update }` | The settings calls, such as `createSettingsService(api)`. |
| `strings` | `TextOverrides<CompanySettingsFormStrings>`, with `validation` as `TextOverrides<CompanySettingsValidationStrings>` | The form's text. |
| `children` | `ReactNode` | The content below the form once the settings have loaded. |

### `LegalPagesEditor` and `LocaleTabs`

`LegalPagesEditor` edits the legal pages one page and one locale at a time, through
`createLegalService`. A locale tab whose page has no content yet gets a dot. A blank title or
content is marked under its field with `strings.validation.required` and toasts `strings.required`,
without a call to the API. An API validation error shows under its field while that page and locale
are open. `{max}` in `tooLong` becomes the title's limit. The pages come from `keys`, else the
service's `keys`, else `LEGAL_PAGE_KEYS`. A page missing from `keyLabels` takes its label from
`defaultLegalPageKeyLabels`, the English labels of the three default pages, or else shows its key.

Below the editor, the earlier versions of the open page and locale are listed newest first, with the
date and time of each in `dateLocale`. The newest is tagged as current. A version opens read-only
below the list with its Markdown rendered. The list loads again after each save. While the page has
no saved versions, or the service has no `listRevisions`, the section says so instead of going away.
The versions need SjolystInnovation.AppKit.SiteSettings with legal page history.

```tsx
<LegalPagesEditor
  service={LegalService}
  keyLabels={{ terms: "Vilkår", privacy: "Personvern", cookies: "Informasjonskapsler" }}
  locales={["no", "en"]}
  localeLabels={{ no: "Norsk", en: "English" }}
  strings={{ save: "Lagre", validation: { required: "Fyll ut feltet.", tooLong: "Maks {max} tegn." } }}
/>
```

| Prop | Type | Description |
| --- | --- | --- |
| `service` | `{ keys?, listAll, save, listRevisions?, getRevision? }` | The legal page calls, such as `createLegalService(api, publicApi)`. |
| `keys` | `readonly K[]` | The pages, in tab order. The editor opens on the first. Defaults to the service's `keys`, else `LEGAL_PAGE_KEYS`. |
| `keyLabels` | `Partial<Record<K, string>>` | Each page's tab label. A page left out uses `defaultLegalPageKeyLabels`, else its key. |
| `locales` | `readonly L[]` | The locales each page is written in. The editor opens on the first. |
| `localeLabels` | `Record<L, string>` | Each locale's tab label. |
| `dateLocale` | `string` | The BCP 47 tag the dates of the earlier versions are written in, such as `nb-NO`. Defaults to the browser's language. |
| `strings` | `TextOverrides<LegalPagesEditorStrings>`, with `validation` as `TextOverrides<LegalPagesValidationStrings>` | The editor's text. |

`LocaleTabs` is the same tab bar on its own, for other translated forms:

```tsx
<LocaleTabs locales={["no", "en"]} labels={{ no: "Norsk", en: "English" }} active={locale} onChange={setLocale} filled={{ no: true, en: false }} />
```

### `AdminUsersPanel`

The users page. It lists every user with their roles, shows deleted users behind a toggle, gives
and takes roles, deletes an account after a `ConfirmDialog`, and invites a user by email. It calls the API
through `createAdminUsersService`. The roles an admin may give come from the service's `roles`, or
from `getRoles` when the app passes it. A service without `roles` needs `getRoles`. You can pass
inline functions, because the panel does not fetch again when they change.

If the API refuses an invite with a validation problem, the panel shows each error under its field
and toasts one of them. An error for a field the form does not show goes in the toast first. The
API's codes show in the app's language:

- `strings.validation` holds the invite field errors: `required`, `tooLong`, `invalidEmail`,
  `unknownRole`, and `emailTaken`. `{max}` in `tooLong` becomes the field's limit.
- `strings.errors` holds the role and invite refusals: `unknownRole`, `ownAdminRole`, `lastAdmin`,
  `roleAssignFailed`, `roleRemoveFailed`, and `emailTaken`.
- `strings.deleteErrors` holds the delete refusals: `lastAdmin` and `accountChangeConflict`. The API
  sends `lastAdmin` for both a role and a delete, with a different message, so each has its own text.

A code the app leaves out keeps its English default, which is the API's English message. For an
unknown code, the panel shows the API's message. The types of these objects are
`AdminUsersValidationStrings`, `AdminUsersErrorStrings`, and `AdminUsersDeleteErrorStrings`.

```tsx
<AdminUsersPanel service={adminUsers} strings={dict.adminUsers} />
```

| Prop | Type | Description |
| --- | --- | --- |
| `service` | `ReturnType<typeof createAdminUsersService>` | The user admin calls. |
| `getRoles` | `() => Promise<string[]>` | The roles an admin may give. Defaults to the service's `roles`. |
| `defaultInviteRole` | `string` | The role a new invite starts with. Defaults to `Admin`. |
| `strings` | `TextOverrides<AdminUsersPanelStrings>` | The text. The panel fills in `{name}` and `{role}` where a text names them. `validation`, `errors`, and `deleteErrors` may name only some codes. |

### `StatHistoryChart`

Draws the admin stats over time: a line per series, a scale from zero to the highest value shown,
and legend buttons that hide and show each line. `data` is one row per day, oldest first, with
`date` as `YYYY-MM-DD`. A missing value counts as zero. Each series, a `StatSeries`, names the field
it plots and its label. It takes the next color of a built-in palette of five unless it has its own
`color`. `strings` holds `empty`, shown when there are no days, and `chart`, the accessible name.

```tsx
<StatHistoryChart
  data={history}
  series={[
    { key: "totalUsers", label: "Users" },
    { key: "contentImages", label: "Images" },
  ]}
  strings={{ empty: "No history yet.", chart: "Stats over time" }}
/>
```

### `EmailStatsPanel`

The stats page card for the transactional email, from the `MapAppKitEmailStats` endpoint of
SjolystInnovation.AppKit.Email through `createEmailStatsService`. It shows the emails sent,
delivered, bounced, and blocked or reported as spam, for the last `days` days. Hard and soft bounces
count together, and so do blocked emails and spam reports. With `separateCounts`, each count the API
returns gets its own row: hard bounces, soft bounces, blocked, spam reports, and invalid addresses.
The title names the days the API answered for. While the stats load, the panel shows `loading`.
When they cannot load, such as when Brevo does not answer, it shows `unavailable` without a toast.
The panel loads again when the days change, not when an inline `service` does, and shows `loading`
until the new days answer.

Give `periods` to let an admin pick the days with a row of buttons next to the title. The panel then
keeps the picked days itself, starting on `days`. Give `onDaysChange` as well to keep the days in the
app, which then passes the picked days back as `days`.

```tsx
<EmailStatsPanel service={createEmailStatsService(api)} strings={{ title: "E-post (siste {days} dager)" }} />

<EmailStatsPanel service={createEmailStatsService(api)} periods={[7, 30, 90]} separateCounts />
```

| Prop | Type | Description |
| --- | --- | --- |
| `service` | `{ get(days?) }` | The email stats call, such as `createEmailStatsService(api)`. |
| `days` | `number` | How many days back the stats go. Defaults to 30. With `periods` and no `onDaysChange`, the days the picker starts on. |
| `periods` | `readonly number[]` | The days an admin can pick between, such as `[7, 30, 90]`. Without it, there is no picker. |
| `onDaysChange` | `(days: number) => void` | Called with the picked days. Give it to control `days` from the app. |
| `separateCounts` | `boolean` | Shows each count on its own row. Defaults to `false`. |
| `strings` | `TextOverrides<EmailStatsPanelStrings>` | `title` and `periodOption`, where `{days}` becomes the days, `sent`, `delivered`, `bounces`, `blocked`, `loading`, and `unavailable`, the rows of `separateCounts` in `hardBounces`, `softBounces`, `blockedOnly`, `spamReports`, and `invalid`, and `period`, the picker's name for screen readers. |
| `className` | `string` | Replaces the card's border and spacing, `rounded-2xl border border-admin-border p-5`, such as to sit in the app's own card. |

## `@sjolystinnovation/app-kit/branding`

The logo and favicon an admin uploads, as the API's `/branding` endpoint returns them. The shape is
the `Branding` type.

### `BrandingProvider` and `useBranding`

`BrandingProvider` holds the branding for the components below it. It takes the branding the server
rendered with, loads it on mount when there is none, and loads it again every five minutes, so an
open tab picks up a change. A failed load keeps what it has. `useBranding()` gives a
`BrandingContextValue`: `branding`, `logoUrl` as a `data:` URL or `null`, and `refresh()`.

```tsx
"use client";
import type { ReactNode } from "react";
import { BrandingProvider, useBranding, type Branding } from "@sjolystinnovation/app-kit/branding";

export function Providers({ initial, children }: { initial: Branding; children: ReactNode }) {
  return (
    <BrandingProvider load={BrandingService.get} initial={initial}>
      {children}
    </BrandingProvider>
  );
}

export function Logo() {
  const { logoUrl } = useBranding();
  return <img src={logoUrl ?? "/logo.png"} alt="" />;
}
```

### `BrandingManager`

The admin form for uploading or removing the logo and favicon. It needs a `BrandingProvider` above
it, and refreshes it after a save. If the API refuses a file, the form shows the reason under that
image and toasts it. A successful save clears it. See
[Field errors in the admin forms](#field-errors-in-the-admin-forms) for `strings.validation`.

```tsx
<BrandingManager
  save={form => BrandingService.update(form)}
  strings={{ validation: { invalidImage: "Ugyldig filformat. Last opp en bildefil.", imageTooLarge: "Filen er for stor. Last opp en fil på 2 MB eller mindre." } }}
/>
```

| Prop | Type | Description |
| --- | --- | --- |
| `save` | `(form: FormData) => Promise<unknown>` | Sends `logo` and `icon` files, and `removeLogo` and `removeIcon` set to `true`. Throw to show the error's message. |
| `strings` | `TextOverrides<BrandingManagerStrings>`, with `validation` as `TextOverrides<BrandingValidationStrings>` | The form's text. |

## `@sjolystinnovation/app-kit/branding/server`

Server only. `brandingIcon({ load, fallbackPath, fallbackType })` is the response for an
`app/icon.ts` route. It serves the favicon set in admin settings when it is a PNG, JPEG, WebP, GIF,
or ICO, and the bundled file otherwise, since an SVG or HTML upload could run script on the site's
origin. Both carry `nosniff` and a sandbox CSP, which a CSP header from the app's `next.config`
replaces. If the route cannot load the branding, it answers 503 with `no-store`, since a browser
would cache the bundled icon in place of the one set in settings.

```ts
// src/app/icon.ts
import { join } from "node:path";
import type { Branding } from "@sjolystinnovation/app-kit/branding";
import { brandingIcon } from "@sjolystinnovation/app-kit/branding/server";

export const dynamic = "force-dynamic";

export default function Icon() {
  return brandingIcon({
    load: () => publicGet<Branding>("/branding", { tags: ["branding"] }),
    fallbackPath: join(process.cwd(), "public", "icon.png"),
    fallbackType: "image/png",
  });
}
```

The route needs `dynamic = "force-dynamic"`, or the build bakes in the icon of the moment. Tag the
fetch and revalidate the tag after a save, so a new icon shows at once.

`iconVersion(data)` is a short digest of the icon bytes, for a manifest icon URL such as
`/icon?v=<digest>`, since Android refreshes a home screen icon only when the manifest changes. The
options type is `BrandingIconOptions`.

## `@sjolystinnovation/app-kit/markdown`

Renders Markdown from an editor or the API, with GitHub tables, task lists, and footnotes. It never
renders raw HTML and sanitizes the output, so the text cannot inject scripts, styles, event
handlers, or `javascript:` links. It works in a server component. It needs `react-markdown`,
`remark-gfm`, and `rehype-sanitize`.

```tsx
import { Markdown } from "@sjolystinnovation/app-kit/markdown";

<div className="space-y-4 text-sm text-gray-700">
  <Markdown>{build.description}</Markdown>
</div>;
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string \| null \| undefined` | | The Markdown. Empty, `null`, or `undefined` renders nothing. |
| `components` | `Components` | | Replaces the element for a tag, such as `{ p: MyParagraph }`. Tags not named keep the default. It gets the props without `node`, so it can spread them onto an element. |
| `externalLinks` | `boolean` | `false` | Whether to open `http` and `https` links in a new tab with `rel="noopener noreferrer"`. Site-relative links stay in the tab. |
| `className` | `string` | | Wraps the output in a `div` with these classes and `wrap-anywhere`, so an element of your own wraps a long word too. Without it the elements render bare, so a parent's `space-y-*` spaces them. |

The text takes its color and size from the parent. A level one heading becomes a level two, since
the page has its own `h1`.

## `@sjolystinnovation/app-kit/legal`

`LegalPageView` renders a legal page, such as terms, privacy, or cookies, as an admin wrote it: the
title, the date it last changed in `dateLocale`, and the Markdown body. If there is no page, it shows
`title` and says the page is missing. It is a server component and needs the same peers as
`markdown`, but neither axios nor next-auth. The route file stays in the app, since Next reads
`revalidate` and the metadata from it.

The entry point also exports the `LegalPage` type, the same one as `api` exports, so a site without
sign-in can type the page without that entry. `LEGAL_PAGE_KEYS` and its `DefaultLegalPageKey` type
are the default pages of the API and of `createLegalService`.

A `LegalPage` has `key`, `locale`, `title`, `bodyMarkdown`, `updatedAt`, and `version`. `version`
names the exact text, such as `2026-10-15T12:00:00.000000Z`. When a user accepts the page, such as
the terms at sign-up or checkout, the app sends `version` back, so the API stores which text the user
accepted. It needs SjolystInnovation.AppKit.SiteSettings with legal page versions.

```tsx
// src/app/[locale]/terms/page.tsx
import { LegalPageView, type LegalPage } from "@sjolystinnovation/app-kit/legal";

export const revalidate = 3600;

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const page = await publicGet<LegalPage>(`/content/legal/terms?locale=${locale}`, { tags: [REVALIDATE_TARGETS.legal] });
  return <LegalPageView page={page} title="Terms" homeHref={`/${locale}`} dateLocale="nb-NO" />;
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `page` | `LegalPage \| null` | The page from the API, or `null` when nobody has written it yet. |
| `title` | `string` | The heading while there is no page. |
| `homeHref` | `string` | The front page's path, for the link at the bottom. |
| `dateLocale` | `string` | The BCP 47 tag the date is written in, such as `nb-NO`. |
| `strings` | `TextOverrides<LegalPageViewStrings>` | The page's text. |

## `@sjolystinnovation/app-kit/sections`

A page built from sections an admin edits: the section types, a renderer registry, and an editor
registry. The shared types are `hero`, `feature`, `text`, `feed`, `contact`, `cta`, `stats`, and
`image`, listed in `SHARED_SECTION_TYPES`. Each section has an `id`, a `type`, and `visible`. The
renderer needs the same peers as `markdown`, and the editor needs sonner.

### Section types and `createSectionFactory`

`Sections<Extensions, LiveStatSources>` is the union of the shared section types. `Extensions` adds
the app's own fields to a type. `LiveStatSources` names the live numbers a stats item can show
besides a static value. An app adds its own section types by adding them to the union.
`SectionOf<Section, "stats">` picks one member.

`createSectionFactory(templates)` builds the app's `createSection(type)` from one template per type.
Each call gives a new id, `visible: true`, and its own copy of the template, so two sections never
share an array. `cloneSection(section)` copies a section with a new id.

```ts
// src/types/content.ts
import { createSectionFactory, type Sections } from "@sjolystinnovation/app-kit/sections";

export type Section = Sections<{ hero: { backgroundImageId: string | null } }, "builds" | "parts">;

export const createSection = createSectionFactory<Section>({
  hero: { heading: "Heading", subheading: "", primaryLabel: "", primaryHref: "#contact", secondaryLabel: "", secondaryHref: "", backgroundImageId: null },
  feature: { heading: "Feature", text: "", bullets: [] },
  text: { heading: "Heading", body: "" },
  feed: { heading: "Latest builds", limit: 3 },
  contact: { heading: "Contact us", text: "" },
  cta: { heading: "Get started", text: "", primaryLabel: "", primaryHref: "" },
  stats: { heading: "", items: [] },
  image: { imageId: null, alt: "", caption: "", layout: "standard", text: "" },
});
```

The member types are `HeroSection`, `FeatureSection`, `TextSection`, `FeedSection`,
`ContactSection`, `CtaSection`, `StatsSection` with its `StatItem`, and `ImageSection` with its
`ImageLayout`. `BaseSection`, `SharedSectionType`, `SectionExtensions`, and `SectionTemplates` are
the building blocks.

### `SectionRenderer`

`SectionRenderer` renders one section through the renderer for its type. It holds no state, so it
works in a server component. A hidden section, or a type with no renderer, renders nothing.

The built-in renderers cover `hero`, `feature`, `text`, `contact`, `cta`, and `image`. `feed` and
`stats` have no default, since only the app knows its items and its live numbers. The `renderers`
prop, a `SectionRenderers<Section>`, replaces a default for the same type and adds the app's own
types. Each renderer is a `SectionRenderFn`: it gets the
section and the render context.

| Prop | Type | Description |
| --- | --- | --- |
| `section` | `Section` | The section to render. |
| `renderers` | `SectionRenderers<Section>` | The app's renderers by type. |
| `context` | `Partial<SectionRenderContext>` | The app's pieces. Anything left out keeps its default. |

| `context` key | Default | Description |
| --- | --- | --- |
| `href` | the path as it is | Maps a button's path, such as `path => localeHref(locale, path)`. |
| `Link` | `SmartLink` | The button link. It gets `SectionLinkProps`. `SmartLink` scrolls to a `#anchor` and uses next/link for the rest. |
| `Image` | `ContentImage` | The image in image sections. It gets `SectionImageProps`: `imageId`, `alt`, `sizes`, `className`, and `width` and `height` where the layout keeps the ratio. |
| `imageDimensions` | `{}` | The intrinsic sizes by image id, as `ImageDimensions`. |

The defaults that take options come from factories: `createTextRenderer({ bodyClassName })`,
`createContactRenderer({ form, className })`, and `createImageRenderer({ intrinsicSize })`. Their
option types are `TextRendererOptions`, `ContactRendererOptions`, and `ImageRendererOptions`.
`heroRenderer`, `featureRenderer`, and `ctaRenderer` take no options. For a different hero, register
your own.

```tsx
// src/components/SectionRenderer.tsx
import {
  SectionRenderer as BaseSectionRenderer,
  createContactRenderer,
  type SectionRenderers,
} from "@sjolystinnovation/app-kit/sections";
import type { Section } from "@/types/content";

const renderers: SectionRenderers<Section> = {
  contact: createContactRenderer({ form: <ContactForm /> }),
  feed: section => <FeaturedBuilds heading={section.heading} limit={section.limit} />,
  stats: section => <StatsBand section={section} />,
};

export default function SectionRenderer({ section, locale }: { section: Section; locale: string }) {
  return <BaseSectionRenderer section={section} renderers={renderers} context={{ href: path => `/${locale}${path}` }} />;
}
```

### `SectionsEditor`

`SectionsEditor` is the controlled admin editor: a card per section with hide, move, duplicate, and
remove, the type's fields, and an add list.

The editor has a built-in editor for each shared type. The `editors` prop, a
`SectionEditors<Section>`, replaces an editor for the same type and adds the app's own types. Each
editor is a component that gets `SectionEditorProps`: `section`, `patch(changes)`, `strings`, and
`images`. The stats editor offers only the manual number until the app registers its live sources.

| Prop | Type | Description |
| --- | --- | --- |
| `sections` | `Section[]` | The sections, in page order. |
| `onChange` | `(sections: Section[]) => void` | Called with the new list after every change. |
| `createSection` | `(type) => Section` | Makes a new section of a type, such as the one from `createSectionFactory`. |
| `images` | `SectionImages` | The app's `upload(file)`, which resolves to `{ id }`, and an optional preview `src(id)`. The preview defaults to `contentImagePath`. |
| `editors` | `SectionEditors<Section>` | The app's editors by type. |
| `types` | `readonly Section["type"][]` | The types the add list offers, in order. Defaults to `SHARED_SECTION_TYPES`. An app with a type of its own passes `[...SHARED_SECTION_TYPES, "gallery"]` with an editor for it in `editors`. |
| `initialAddType` | `Section["type"]` | The add list's first choice. Defaults to the first of `types`. |
| `cloneSection` | `(section) => Section` | Copies a section for duplicate. Defaults to `cloneSection`. |
| `strings` | `TextOverrides<SectionsEditorStrings>` | The editor's text. |
| `typeLabels` | `Partial<Record<Section["type"], string>>` | The name of each type, on its badge and in the add list. Defaults to `defaultSectionTypeLabels`. |
| `unwrapped` | `boolean` | Whether to leave out the wrapping element, for a page that already spaces its children. |

Build an app editor from the exported ones. `HeroSectionEditor` takes `media` between the subheading
and the buttons. `FeedSectionEditor` takes `children` and the grid `className`. `StatsSectionEditor`
takes the live `sources`, each a `StatSource`. The other editors are `FeatureSectionEditor`,
`TextSectionEditor`, `ContactSectionEditor`, `CtaSectionEditor`, and `ImageSectionEditor`.
`ImagePicker` and `SectionField` work on their own in an app's editor.

```tsx
"use client";
import { useState } from "react";
import { SectionsEditor, StatsSectionEditor, type SectionEditorProps, type SectionOf } from "@sjolystinnovation/app-kit/sections";
import { createSection, type Section } from "@/types/content";

const Stats = (props: SectionEditorProps<SectionOf<Section, "stats">>) => (
  <StatsSectionEditor {...props} sources={[{ value: "builds", label: "Published builds (live)", defaultItemLabel: "Builds" }]} />
);

export function HomePageEditor({ initial }: { initial: Section[] }) {
  const [sections, setSections] = useState(initial);
  return (
    <SectionsEditor
      sections={sections}
      onChange={setSections}
      createSection={createSection}
      images={{ upload: ImageService.upload }}
      editors={{ stats: Stats }}
    />
  );
}
```

## `@sjolystinnovation/app-kit/seo`

Search engine helpers for one site: canonical URLs with hreflang, page metadata with Open Graph,
sitemap entries, `robots.txt`, and schema.org structured data. It works in a server component.
`defineSite` binds them to the site's name, canonical origin, and locales:

```ts
// src/lib/seo/site.ts
import { defineSite } from "@sjolystinnovation/app-kit/seo";

export const site = defineSite({
  name: "Example",
  url: "https://www.example.com",
  titleSeparator: " | ",
  locales: ["no", "en"],
  defaultLocale: "no",
  localeTags: { no: "no", en: "en" },
  tagline: locale => (locale === "no" ? "Et eksempel" : "An example"),
});
```

| Option | Type | Description |
| --- | --- | --- |
| `name` | `string` | The site's name, in titles, Open Graph, and structured data. |
| `url` | `string` | The canonical origin, without a trailing slash. |
| `titleSeparator` | `string` | The text between a page title and the site name. |
| `locales` | `string[]` | The locale segments every page is under. A site without them leaves it out, and its paths have no segment. |
| `defaultLocale` | `string` | The locale `x-default` points at. Defaults to the first. |
| `localeTags` | `Record<locale, string>` | The BCP 47 tag per locale. Defaults to the locale. |
| `tagline` | `(locale) => string` | The line after the name in the default title and the share image's alt text. |
| `shareImagePath` | `string` | The share image route below each locale. Defaults to `/og`. |

The site provides:

- `localePath(locale, path)`, `absoluteUrl(path)`, `absoluteLocaleUrl(locale, path)`, and
  `languageAlternates(path)`. Paths get a leading slash and no trailing slash.
- `siteMetadata({ locale, description, manifest })` for the locale root layout: the title template,
  `metadataBase`, the index directive, and the front page's canonical.
- `pageMetadata({ locale, path, title, description, images })` for a page: the canonical URL,
  hreflang, and Open Graph with the locale's share image unless `images` is given.
- `localeEntries(path, { locales, lastModified })` for `sitemap.ts`: one entry per locale, each
  listing the others. It leaves out `lastModified` when that is unknown. A site without locales gets
  one entry per page.
- `forEachLocale(load)` runs `load` for every locale at once and keys the results by locale.
- `legalEntries({ keys, updatedAt })` gives the legal pages' entries, `/terms`, `/privacy`, and
  `/cookies` unless `keys` says otherwise, such as the legal service's `keys`. Each is dated by the
  timestamp `updatedAt` returns for it.
- `robots({ privatePaths, privateRootPaths, indexable })` for `robots.ts`. It disallows the private
  paths under every locale segment. A deployment that is not production disallows everything.
- `organizationNode(company, { type, sameAs, country, image, logo })`, `webSiteNode(locale)`,
  `breadcrumbNode(crumbs, pageUrl)`, `itemListNode(paths, pageUrl)`, `siteId(fragment)`, and `ids`
  for structured data.

```tsx
// src/app/robots.ts
export const dynamic = "force-dynamic";
export default () => site.robots({ privatePaths: ["/admin", "/login"], privateRootPaths: ["/api/"] });
```

```tsx
// src/app/sitemap.ts
export const revalidate = 3600;
export default async () => [
  ...site.localeEntries(""),
  ...(await site.legalEntries({
    updatedAt: async (key, locale) => (await publicGet<LegalPage>(`/content/legal/${key}?locale=${locale}`))?.updatedAt,
  })),
];
```

```tsx
// in a page
<JsonLd nodes={[site.organizationNode(company), site.webSiteNode(locale)]} />
```

`isIndexableEnvironment()` reads `SITE_ENV`. `prod`, `production`, and unset or blank count as
production, so a missing variable never deindexes the live site. `robots.ts` needs
`dynamic = "force-dynamic"`, so it reads the variable per request.

The package also exports `JsonLd`, `serializeGraph`, `ref`, `NOINDEX`, `LEGAL_PAGE_KEYS`,
`SHARE_IMAGE_SIZE`, `latest`, and `parseTimestamp`, and the types `DefaultLegalPageKey`, `Site`, `SiteConfig`,
`SiteMetadataInput`, `PageMetadataInput`, `LocaleEntryOptions`, `LegalEntriesInput`, `RobotsInput`,
`OrganizationOptions`, `OrganizationInfo`, `Crumb`, `SchemaNode`, and `SchemaRef`.

## `@sjolystinnovation/app-kit/seo/og`

`shareImage({ name, tagline, colors })` renders the default share preview, a PNG at
`SHARE_IMAGE_SIZE`: the name, a bar in `colors.primary`, and the tagline. The colors are literals,
since the image renders outside the browser. Return it from the route that `pageMetadata` points at.
It is a route, not the `opengraph-image` file convention, since a page's own `openGraph` block
replaces that image.

```tsx
// src/app/[locale]/og/route.tsx
import { shareImage } from "@sjolystinnovation/app-kit/seo/og";

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return shareImage({
    name: site.name,
    tagline: locale === "no" ? "Et eksempel" : "An example",
    colors: { background: "#0f172a", foreground: "#ffffff", primary: "#38bdf8" },
  });
}
```

The options type is `ShareImageInput`.

## `@sjolystinnovation/app-kit/payments`

The page a user comes back to from a payment provider, such as after approving a Vipps payment or
agreement. The .NET side of the Vipps calls is `SjolystInnovation.AppKit.Vipps` on NuGet.

`usePollUntilFinal(fetcher, isFinal, { retries, delayMs })` fetches until the value is final, since
the provider may confirm a moment after the user is back. It polls every 4 seconds, 8 more times at
most, and stops on a failed fetch and on unmount. It gives `data`, `loading`, and `refresh()`, and
each fetch uses the latest `fetcher` and `isFinal`. Its types are `PollOptions` and `PollResult`.

`PaymentReturn` shows the outcome: confirmed, still pending, or failed. It takes the text and the
way on for each state. When you pass `onRefresh`, it shows a refresh button while pending.
The title, text and note sit in one polite live region, so a screen reader announces the new text
when the state changes from pending to confirmed or failed. It does not announce on first render.

```tsx
"use client";
import { PaymentReturn, usePollUntilFinal } from "@sjolystinnovation/app-kit/payments";

export function OrderReturn({ orderId }: { orderId: string }) {
  const { data: order, loading, refresh } = usePollUntilFinal(
    () => ShopService.getOrder(orderId),
    o => o != null && o.status !== "Pending",
  );
  if (loading) return <p>Loading…</p>;

  return (
    <PaymentReturn
      state={order?.status === "Paid" ? "success" : order?.status === "Pending" ? "pending" : "failed"}
      success={{ title: "Payment received!", body: "Your order is confirmed.", href: "/shop", cta: "Back to shop" }}
      pending={{ title: "Payment pending", body: "Vipps is confirming it.", note: "You get a receipt by email.", href: "/profile/billing", cta: "View billing" }}
      failed={{ title: "Payment failed", body: "No charge was made.", href: "/shop", cta: "Try again" }}
      onRefresh={refresh}
    />
  );
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `state` | `"success" \| "pending" \| "failed"` | Which content to show. The type is `PaymentReturnState`. |
| `success`, `pending`, `failed` | `{ title, body, href, cta, note?, extra? }` | The text, the button's target and text, a smaller note line, and anything more, per state. The type is `PaymentReturnContent`. |
| `onRefresh` | `() => void` | Shows a refresh button while pending. |
| `refreshLabel` | `string` | The refresh button's text. Defaults to `Check again`. |
| `className` | `string` | Classes for placing it, on the outer element. |

`formatNok(ore)` formats øre as kroner, such as `NOK 373,75`.

`parseKroner(typed)` reads the kroner a user typed as whole øre. It takes whole kroner, or kroner with
one or two decimals after a comma or a dot, and gives `null` for anything else. The sum is done on
integers, so `0.29` is always 29 øre. `kroner(ore)` goes the other way, as an input or an accounting
system takes it: no grouping, a comma decimal, and two decimals, such as `373,75`.

```ts
import { kroner, parseKroner } from "@sjolystinnovation/app-kit/payments";

parseKroner("59,5"); // 5950
kroner(5950); // "59,50"
```

## `@sjolystinnovation/app-kit/consent`

Consent to marketing tools, and the Meta Pixel, TikTok Pixel and Google Analytics loaded only after it. The entry point needs no
optional peer, only Next and React.

The legal ground is the Norwegian Electronic Communications Act (ekomloven) § 3-15 and the EDPB
guidelines 2/2023. A tracking pixel and its script may not be stored on or read from the visitor's
device before they consent. So `MetaPixel` injects nothing from Meta, not even `fbevents.js`,
until the visitor has pressed Accept. Rejecting is one press, as easy as accepting, and the footer
link makes withdrawing as easy too. The noscript image of Meta's base code is left out, since it
loads without consent, and Advanced Matching stays off. `TikTokPixel` likewise loads nothing from
TikTok, not even `events.js`, until the visitor has pressed Accept, and `GoogleAnalytics` loads
nothing from Google, not even `gtag/js`.

```tsx
// src/app/[locale]/layout.tsx
import { ConsentBanner, isValidPixelId, MetaPixel } from "@sjolystinnovation/app-kit/consent";
import { nbConsentBannerStrings } from "@sjolystinnovation/app-kit/locales/nb";

// The rules a stored choice must meet. noticeVersion is the date the cookie page last changed, so a
// choice made under an older notice is asked for again.
const consent = { noticeVersion: "2026-10-24", maxAgeDays: 365 };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const pixelId = await getMarketingPixelId(); // null when no pixel is set up
  return (
    <>
      {children}
      <ConsentBanner
        {...consent}
        enabled={isValidPixelId(pixelId)}
        cookiesHref="/no/informasjonskapsler"
        logEndpoint={`${process.env.NEXT_PUBLIC_API_URL}/consent`}
        strings={nbConsentBannerStrings}
      />
      <MetaPixel {...consent} pixelId={pixelId} />
    </>
  );
}
```

Pass `isValidPixelId(pixelId)` as `enabled`, so the banner never asks about a pixel that would not
load. Pass the same `noticeVersion` and `maxAgeDays` to `ConsentBanner` and `MetaPixel`, and to
`useConsent` or `getConsent` anywhere else that reads the choice. The type of that object is
`ConsentOptions`.

```tsx
// In the footer
import { ConsentSettingsLink, isValidPixelId } from "@sjolystinnovation/app-kit/consent";

<ConsentSettingsLink enabled={isValidPixelId(pixelId)} className="hover:underline" />;
```

### The consent store

The choice is stored in `localStorage` under the key `consent`, as `{ consentId, marketing, version,
decidedAt, noticeVersion }`, with `decidedAt` an ISO 8601 timestamp. `noticeVersion` is there only
when the app passes one. `consentId` is a random UUID made on the browser's first choice and kept
for every later one. It is not derived from anything about the visitor. It is not a cookie, since
the server never needs it and a cookie would travel with every request. It has no expiry and stays
until the visitor clears the site's data or chooses again.

`version` is the version of the record's shape, `CONSENT_VERSION`. `noticeVersion` is the version
of the notice the visitor agreed to, which the app sets, such as the date its cookie page last
changed. A record of another `version`, a record made for another `noticeVersion`, a record older
than `maxAgeDays`, a broken record, or storage that throws counts as no choice, so the banner asks
and nothing loads. `maxAgeDays` defaults to 365, `DEFAULT_CONSENT_MAX_AGE_DAYS`, so a visitor is
asked again after twelve months. The page checks again on each navigation, when the window gets
focus, and when the tab becomes visible, so a choice that grows too old in an open tab turns the
pixel off and brings the banner back. It also rereads storage then, and whenever another tab
changes the choice, with or without a component on the page.

`noticeVersion` must be 1 to 64 of the characters `A-Z`, `a-z`, `0-9`, `.`, `_` and `-`, which the
consent log accepts. `ConsentBanner` and `setConsent` throw for anything else in development, so the
mistake shows at once. `isValidNoticeVersion` is the check. When storage
cannot be written, the choice holds for the page until it reloads. A choice made in another tab
applies at once.

- `useConsent(options?)` gives `{ ready, record, marketing, reopened }`. The server and the
  first render in the browser get `ready: false` and no consent, so the page hydrates cleanly, and
  storage is read right after. The type is `ConsentState`.
- `getConsent(options?)` reads the same state outside React. `options` is the `ConsentOptions`
  object, `{ noticeVersion?, maxAgeDays? }`.
- `openConsentSettings()` shows the banner again, and `closeConsentSettings()` hides it again
  without changing the choice.
- `setConsent({ marketing, noticeVersion?, log? })` stores a choice, closes the banner, and
  returns the stored record. With `log: { endpoint, source, credentials? }` it also posts the
  choice to the consent log, as `ConsentBanner` does. The type is `ConsentChoice`. It is for a
  custom banner only. Call it only from the visitor's own action, such as a button press, since
  consent has to be an active choice.
- `logConsent(record, { endpoint, source, credentials? })` posts a stored record to the consent
  log on its own. Its promise always resolves, also when the request fails.
- `CONSENT_STORAGE_KEY` and `CONSENT_VERSION` are the key and the record version. The record type is
  `ConsentRecord`.

### `ConsentBanner`

A labelled region at the bottom of the page, with the purpose, a link to the cookie page, and
Reject and Accept buttons. The two buttons share one class, so they have the same size, weight,
and color. The banner is not a modal. It neither traps focus nor covers the page. It shows while
there is no choice, and again after `openConsentSettings`, when it takes focus and gives it back to
the opener once the visitor is done. Reopened over an earlier choice, it also has a Close button,
and Escape closes it. Both keep that choice. On the first ask there is no way past it but a choice,
though the page behind it stays usable. It renders nothing on the server.

| Prop | Type | Description |
| --- | --- | --- |
| `enabled` | `boolean` | Whether the app uses a marketing tool. Pass `isValidPixelId(pixelId)`. When it is false, the banner never shows. |
| `cookiesHref` | `string` | The path of the cookie page. |
| `noticeVersion` | `string` | The version of the notice, stored with the choice. A choice made for another version is asked for again. Use 1 to 64 of `A-Z`, `a-z`, `0-9`, `.`, `_` and `-`. Pass the same value to `MetaPixel`. |
| `maxAgeDays` | `number` | How many days a choice holds before it is asked for again. Defaults to 365. Pass the same value to `MetaPixel`. |
| `logEndpoint` | `string` | The URL of the consent log. Every choice is posted there. Leave it out to keep no log. |
| `logCredentials` | `RequestCredentials` | The `credentials` of the log request. Defaults to `"omit"`. |
| `placement` | `"fixed" \| "inline"` | Where it shows. The default is `"fixed"`, at the bottom of the screen. `"inline"` puts it in the normal flow at the full width of its parent, for an app that stacks its own notices. It enters the flow only once the browser has read the choice, so put it in a fixed or reserved container to avoid a layout shift. It keeps working inside a parent with `pointer-events: none`. |
| `className` | `string` | Classes for placing it, on the outer element. |
| `strings` | `TextOverrides<ConsentBannerStrings>` | The title, the text, the link text, and the button labels. The default text names Meta Pixel and its purpose. |

### The consent log

With `logEndpoint`, the banner posts every choice there as JSON, so the app can show later what a
browser chose and under which notice:

```json
{
  "consentId": "6f1c1f9e-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
  "marketing": true,
  "noticeVersion": "2026-10-24",
  "schemaVersion": 1,
  "source": "banner"
}
```

`source` is `banner` on the first ask and `settings` when the visitor reopened the banner.
`schemaVersion` is the stored record's `version`. The log requires a `noticeVersion` of 1 to 64 of
the characters `A-Z`, `a-z`, `0-9`, `.`, `_` and `-`, so the payload carries `"1"`,
`DEFAULT_LOG_NOTICE_VERSION`, when the app sets none. A choice with an invalid `noticeVersion`,
which only production lets through, is stored but not posted, so the log never names a notice the
visitor did not see. Those choices are missing from the log on purpose, since development throws on
the same value first. Set your own `noticeVersion` anyway, so the
log shows which notice each choice was made under. The
payload holds no IP address and nothing about the visitor, only the random `consentId`. The
types are `ConsentLogPayload` and `ConsentSource`.

The request is a `fetch` POST with `keepalive`, so it finishes even when the page unloads right
after. The banner does not wait for it, and a failed request is ignored. The choice stands either
way. It sends no cookies, `credentials: "omit"`, like the rest of app-kit, which sends a bearer
token rather than cookies. Pass `logCredentials` to change that. A log on another origin than the
site needs CORS for a JSON POST, and its origin in `connect-src`.

### `ConsentSettingsLink`

A button for the footer that calls `openConsentSettings`. It renders nothing when `enabled` is
false. `className` replaces its default classes, and `strings.label` its text, which defaults to
"Cookie settings" and to «Innstillinger for informasjonskapsler» in `locales/nb`.

### `MetaPixel` and `trackPixel`

`MetaPixel` takes `pixelId`, 5 to 20 digits, and renders nothing for anything else. It takes the
same `noticeVersion` and `maxAgeDays` as the banner. Once marketing consent is true, it adds
Meta's base code and `fbevents.js`, calls `fbq('init', pixelId)` with no user data, and sends a
PageView for the page. Before `init` it calls `fbq('set', 'autoConfig', false, pixelId)`, which
turns off Meta's automatic events, such as button clicks and page metadata. The pixel sends page
views and the events the app tracks, which is what a cookie page can promise, and nothing more.

Pass `autoConfig` to leave Meta's
[automatic configuration](https://developers.facebook.com/documentation/meta-pixel/advanced) on.
`MetaPixel` then skips the `set` call, and Meta's default holds: the pixel also sends automatic
events from button clicks and page metadata. The cookie page should then say so. It defaults to
false.

That PageView is for the page where the pixel starts: the first page load with consent, or the
page where the visitor accepts. A new Accept after a withdrawal sends one more. `MetaPixel` tracks
no PageView of its own on client navigation. Meta's `fbevents.js` counts each client navigation as
a PageView itself, from `pushState`, `replaceState` and `popstate`. A check against the real
script, version 2.9.427, confirmed one PageView per navigation, including a navigation that
changes only the query string. The script also drops a second PageView tracked by hand in the same
page load, so tracking navigations here as well would gain nothing. `fbq.disablePushState` is left
unset on purpose, since setting it would leave client navigations uncounted. When the last
`MetaPixel` goes away, it revokes consent in the pixel, so that history tracking stops too, and
keeps the cookies. The next start grants again and sends one PageView.

The revoke waits for the current task to finish, so a StrictMode re-run or a remount in the same
task neither revokes nor sends another PageView. Two edges follow from that, and both are accepted.
The client navigation that unmounts the last `MetaPixel` still gets one PageView from Meta's script,
because its `pushState` runs before the deferred revoke. An unmount and a remount in separate tasks,
such as across a transition or a Suspense boundary, revoke and then start again, with one more
PageView call for the same URL. Meta does not count that one twice. The check against the real
script, version 2.9.427, showed that `fbevents.js` drops a repeated PageView tracked by hand within
one page load.

When the visitor withdraws, it calls `fbq('consent', 'revoke')` once and sends no more events. Every
`MetaPixel` on the page withdraws, judged under the rules of the page's first start, also one whose
own rules differ. Without consent it also removes the `_fbp` and `_fbc` cookies on the host and its
parent domains, even those left from an earlier visit when the pixel never loaded on this page. A
new Accept grants again without loading the script twice, and counts the page it happens on.
A `MetaPixel` that unmounts or loses its `pixelId` keeps the cookies, so an app that drops the pixel
calls `clearPixelCookies()` to remove them. Call it after the `MetaPixel` has unmounted, since a
running pixel sets them again.

Meta sets `_fbp` on the site's registrable domain, such as `example.com`, which is why the
cookies are removed on the parent domains too. So apps on subdomains of one domain, such as
`shop.example.com` and `blog.example.com`, must share one consent setup. Otherwise a reject in one
app deletes the cookie the other app's pixel uses.

Events are sent only while a `MetaPixel` runs the pixel. Once the last one unmounts, loses its
`pixelId`, or the pixel is stopped, nothing more is sent, even while consent holds. Every event,
`trackPixel` included, also checks the choice again under the `noticeVersion` and
`maxAgeDays` the pixel was started with. A custom event stops the moment the choice expires or the
stored choice is for another notice, before any navigation or focus has rechecked it.

Meta's pixel cannot drop an ID once it has had `init`. So the first `pixelId` a page starts stays
until the page reloads, and so do its `noticeVersion`, `maxAgeDays` and `autoConfig`. A `MetaPixel` with a
different ID or different rules after that does not start or hold the pixel, and warns in
development when it tries to. It still withdraws, as above. A new notice version therefore takes
effect from the next page load.

`trackPixel(event, params?, options?)` sends an event. It returns true when it handed the event to
`fbq`, such as for recording that a Purchase was tracked, and false when it sent nothing. True is
not proof of delivery, since the request to Meta can still fail or be blocked. Meta's standard
events, such as `Purchase`, go through `track` and any other name through `trackCustom`.
`options.eventID` is passed on, so Meta drops a duplicate of the same event. It does nothing on the
server, before the pixel has loaded, and without consent, so it is safe to call from any click
handler.

```ts
import { trackPixel } from "@sjolystinnovation/app-kit/consent";

trackPixel(
  "Purchase",
  { content_ids: [slug], content_type: "product", num_items: 1, value: 499, currency: "NOK" },
  { eventID: orderReference },
);
```

`isValidPixelId(id)` is the check `MetaPixel` uses. `META_PIXEL_SCRIPT_SRC` is the script's URL.

The pixel needs these sources in the Content-Security-Policy. With
[`defineAppConfig`](#sjolystinnovationapp-kitnext-config):

```ts
defineAppConfig({
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  dev: process.env.NODE_ENV !== "production",
  scriptSrc: ["https://connect.facebook.net"],
  imgSrc: ["https://www.facebook.com"],
  connectSrc: ["https://www.facebook.com", "https://connect.facebook.net"],
  frameSrc: ["https://www.facebook.com"],
  formAction: ["https://www.facebook.com"],
});
```

### `TikTokPixel`, `trackTikTok` and `identifyTikTok`

`TikTokPixel` takes `pixelId`, 10 to 32 capital letters and digits, and renders nothing for
anything else. It takes the same `noticeVersion` and `maxAgeDays` as the banner, and follows the
same rules as `MetaPixel`: it loads nothing before consent, counts StrictMode as one mount, keeps
the first ID and rules for the page, and sends events only while a `TikTokPixel` runs the pixel.
Pass `enabled={isValidPixelId(metaId) || isValidTikTokPixelId(tiktokId) || isValidGoogleAnalyticsId(measurementId)}`
to the banner, so it asks whenever the app uses any of them.

It uses TikTok's
[consent mode](https://business-api.tiktok.com/portal/docs/pixel-cookie-consent-mode/v1.3). Once
marketing consent is true, it adds TikTok's base code with `holdConsent`, `revokeConsent` and
`grantConsent`, calls `ttq.holdConsent()` and then `ttq.load(pixelId, { historyObserver: false })`,
then `ttq.grantConsent()`, and sends `ttq.page()` for the page. With TikTok's history tracking off,
it sends `ttq.page()` itself whenever the URL changes, its query and hash included, through
`pushState`, `replaceState` or Back and Forward, while a `TikTokPixel` is mounted. TikTok counts a
URL once until another URL has been counted. So a remount on the URL the last mount left, a return
to that URL from a route without a `TikTokPixel`, and a new accept on it after a withdrawal send no
page view. No page view from a
time without a mounted `TikTokPixel` is held and sent later. A pixel the page loaded itself, before
`TikTokPixel` started, keeps TikTok's own history tracking, so its page views from such a time are
still held and sent on the next grant. On withdrawal it calls `ttq.revokeConsent()` once
and removes the `_ttp`, `_tt_enable_cookie`, `ttclid` and `ttcsid` cookies and each `ttcsid_` cookie,
on the host and its parent domains. TikTok's script then sends one notice of the revoke to TikTok,
and nothing more. When the last `TikTokPixel` goes away while consent holds, it calls
`ttq.holdConsent()`, not `revokeConsent`, and keeps the cookies, since TikTok deletes data it
collected from a visitor who revokes. The next start grants again. An app
that drops the pixel calls `clearTikTokPixelCookies()` to remove them, after the `TikTokPixel` has
unmounted, since a running pixel sets them again. It removes every `ttcsid_` cookie on the domain,
also those of another pixel.

Unlike Meta's `autoConfig`, TikTok's automatic events and Automatic Advanced Matching cannot be
switched off in code. `events.js` turns on what TikTok's server says for the pixel, such as
automatic clicks, page metadata and Automatic Advanced Matching. They are set in TikTok Events
Manager. So either the app's cookie page describes them, or the owner turns them off there.

`trackTikTok(event, params?, { eventId? })` sends an event and returns true when it handed it to
`ttq`. Event names are case-sensitive. `eventId` goes in the third argument as `event_id`, so
TikTok drops a duplicate of the same event. `price` is per item and `value` is the order total.

`identifyTikTok({ email?, phoneNumber?, externalId? })` sends the visitor's details for Advanced
Matching. Call it right before the event it is for. Pass the raw values, since the pixel hashes them
in the browser. The email is trimmed and lowercased. Spaces, hyphens, dots and parentheses are
removed from the phone number, and a number that is then not in E.164, such as `+4712345678`, is
left out. A number without a leading `+` is always left out. Each missing detail is sent as an empty string, as TikTok asks. It
returns true when it handed the details to `ttq`. Both functions do nothing on the server, before
the pixel has loaded, and without consent.

```ts
import { identifyTikTok, trackTikTok } from "@sjolystinnovation/app-kit/consent";

identifyTikTok({ email, externalId: userId });
trackTikTok(
  "Purchase",
  {
    contents: [{ content_id: slug, content_name: name, quantity: 1, price: 499 }],
    content_type: "product",
    value: 499,
    currency: "NOK",
  },
  { eventId: orderReference },
);
```

`isValidTikTokPixelId(id)` is the check `TikTokPixel` uses. `TIKTOK_PIXEL_SCRIPT_SRC` is the
script's URL. The pixel needs these sources in the Content-Security-Policy:

```ts
const tiktok = ["https://analytics.tiktok.com", "https://analytics-ipv6.tiktokw.us", "https://ads.tiktok.com"];

defineAppConfig({
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  dev: process.env.NODE_ENV !== "production",
  scriptSrc: tiktok,
  imgSrc: tiktok,
  connectSrc: tiktok,
  frameSrc: ["bytedance:", "sslocal:"],
});
```

### `GoogleAnalytics` and `trackGoogleAnalytics`

`GoogleAnalytics` takes `measurementId`, a GA4 measurement ID such as `G-ABC123DEF4`, and renders
nothing for anything else. `isValidGoogleAnalyticsId(id)` is the check, `G-` and then 4 to 20
capital letters and digits. It takes the same `noticeVersion` and `maxAgeDays` as the banner, and
loads under the same marketing consent as the pixels. It follows the same rules as `TikTokPixel`: it
loads nothing before consent, counts StrictMode as one mount, keeps the first ID and rules for the
page, and sends events only while a `GoogleAnalytics` runs it. Pass
`enabled={isValidPixelId(metaId) || isValidTikTokPixelId(tiktokId) || isValidGoogleAnalyticsId(measurementId)}`
to the banner, the same check as for `TikTokPixel`.

It uses Google's
[basic consent mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic).
Nothing from Google loads before consent, not even `gtag/js`. Once marketing consent is true, it sets
up `window.dataLayer` and `gtag` as Google's snippet does, then calls in this order:
`gtag('consent', 'default', ...)` with `ad_storage`, `ad_user_data`, `ad_personalization` and
`analytics_storage` all denied, `gtag('js', new Date())`, `gtag('consent', 'update', {
analytics_storage: 'granted' })` and `gtag('config', measurementId)`. Then it adds
`https://www.googletagmanager.com/gtag/js?id=<measurementId>`. Google asks for the consent default
before any command that sends data, so it comes first. The ad signals stay denied, since this only
measures. No Google Ads data is sent.

`config` sends the page view of the page where it starts. GA4's enhanced measurement counts later
client navigations from browser history events, so `GoogleAnalytics` sends no page view of its own
on navigation. Keep "Page changes based on browser history events" on under Enhanced measurement
in the GA4 web data stream. It is on by default. Without it, only the first page of each visit is
counted. With it and a page view sent by hand as well, each navigation would count twice.

A consent update to denied does not stop a loaded `gtag.js`. Google's
[consent mode overview](https://developers.google.com/tag-platform/security/concepts/consent-mode)
says that when storage is denied, tags store no cookies and instead send "measurements without
cookies" to Google. So on withdrawal it sets Google's
[opt-out flag](https://developers.google.com/tag-platform/security/guides/privacy#turn-off-analytics)
`window['ga-disable-<measurementId>'] = true`, which makes the tag send nothing and set no cookie.
It also calls `gtag('consent', 'update', { analytics_storage: 'denied' })` once, and removes the
`_ga` cookie and each `_ga_` cookie on the host and its parent domains, even those left from an
earlier visit. When the last `GoogleAnalytics` goes away while consent holds, it sets the flag and
keeps the cookies. The next start sets the flag back to false and grants `analytics_storage` again.
It does not load the script or call `config` twice. After a stop it also sends
`gtag('event', 'page_view')` for the page it happens on, as `TikTokPixel` and `MetaPixel` do. After
the last release it sends that page view only when the URL has changed since the release, since the
tag counted the page it released on and counted nothing while the flag was on. A StrictMode re-run
or a remount in the same task keeps the flag off and sends no second page view.
An app that drops Google Analytics calls `clearGoogleAnalyticsCookies()` to remove the cookies, after
the `GoogleAnalytics` has unmounted, since a running tag sets them again. It removes every `_ga_`
cookie on the domain, also those of another measurement ID.

A `window.dataLayer` already on the page, such as from Tag Manager, is kept, and its commands are
added after the page's own. A `window.gtag` already there is kept too. A `window.dataLayer` that is
not an array keeps Google Analytics off, with a warning in development. So does one that already
holds a `config` or an `event` command, since that command would run before the consent defaults.

`trackGoogleAnalytics(event, params?)` sends `gtag('event', event, params)` and returns true when it
handed the event to `gtag`. It does nothing on the server, before Google Analytics has started,
with no `GoogleAnalytics` mounted, and without consent.

```ts
import { trackGoogleAnalytics } from "@sjolystinnovation/app-kit/consent";

trackGoogleAnalytics("purchase", {
  transaction_id: orderReference,
  value: 499,
  currency: "NOK",
  items: [{ item_id: slug, item_name: name, quantity: 1, price: 499 }],
});
```

`GOOGLE_ANALYTICS_SCRIPT_SRC` is the script's URL. Google's
[CSP guide](https://developers.google.com/tag-platform/security/guides/csp) lists these sources for
Google Analytics without any Ads features. Its `script-src-elem` source goes in `scriptSrc`:

```ts
defineAppConfig({
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  dev: process.env.NODE_ENV !== "production",
  scriptSrc: ["https://www.googletagmanager.com"],
  imgSrc: ["https://www.googletagmanager.com", "https://*.google-analytics.com"],
  connectSrc: ["https://www.googletagmanager.com", "https://*.google-analytics.com", "https://*.google.com"],
});
```

A property linked to Google Ads needs the guide's longer list instead.

The app's cookie and privacy pages still have to describe each pixel and Google Analytics, the
cookies they set, and how to withdraw. The banner and the loaders only make sure that nothing
reaches Meta, TikTok or Google before consent.

## `@sjolystinnovation/app-kit/locales/nb`

Norwegian (bokmål) text for every component that takes `strings`, one complete object per
component, typed against its strings type. Pass an object as it is, or spread it and change a few
keys. The field errors follow Norwegian public services. They name the field or the problem first,
say what is wrong and how to fix it, and use Altinn's phrasing, such as "Du må fylle ut" and "Bruk
{max} eller færre tegn". The entry point imports no peer dependency, so a server component can use
it.

| Export | For |
| --- | --- |
| `nbCredentialsFormStrings` | `CredentialsForm`, and `formStrings` of `LoginPage` and `SessionExpiryGuard` |
| `nbLoginPageStrings` | `LoginPage` |
| `nbSessionExpiryGuardStrings` | `SessionExpiryGuard` |
| `nbResetPasswordFlowStrings` | `ResetPasswordFlow`, with its field error and refusal codes |
| `nbPasswordStrings` | `passwordSchema`, `passwordProblems`, and `passwordStrings` of `ResetPasswordFlow` |
| `nbErrorStateStrings`, `nbNotFoundStateStrings` | `ErrorState` and `NotFoundState` |
| `nbConfirmDialogStrings` | `ConfirmDialog` |
| `nbCompanySettingsFormStrings` | `CompanySettingsForm`, with its field error codes |
| `nbAdminShellStrings` | `AdminShell` |
| `nbAdminUsersPanelStrings` | `AdminUsersPanel`, with its field error, refusal, and delete codes |
| `nbLegalPagesEditorStrings`, `nbLegalPageKeyLabels` | `LegalPagesEditor` and its `keyLabels` for the default pages |
| `nbStatHistoryChartStrings` | `StatHistoryChart` |
| `nbEmailStatsPanelStrings` | `EmailStatsPanel` |
| `nbBrandingManagerStrings` | `BrandingManager`, with its refusal codes |
| `nbLegalPageViewStrings` | `LegalPageView` |
| `nbSectionsEditorStrings`, `nbSectionTypeLabels` | `SectionsEditor` and its `typeLabels` |
| `nbConsentBannerStrings`, `nbConsentSettingsLinkStrings` | `ConsentBanner` and `ConsentSettingsLink` |

```tsx
import { CompanySettingsForm } from "@sjolystinnovation/app-kit/admin";
import { nbCompanySettingsFormStrings, nbCredentialsFormStrings, nbLoginPageStrings } from "@sjolystinnovation/app-kit/locales/nb";
import { LoginPage } from "@sjolystinnovation/app-kit/session/react";

<>
  <LoginPage redirectTo="/admin" resetHref="/reset-password" strings={nbLoginPageStrings} formStrings={nbCredentialsFormStrings} />
  <CompanySettingsForm service={SettingsService} strings={{ ...nbCompanySettingsFormStrings, saved: "Lagret" }} />
</>;
```

## `@sjolystinnovation/app-kit/testing`

Test doubles for the modules every app's tests mock: `next-auth/react`, `next/navigation`, `sonner`
or `@sjolystinnovation/app-kit/toast`. vitest hoists `vi.mock` above
the file's imports, so the factory imports the helpers itself. The test imports the same module to
set the state and read the spies. The state lasts for the whole file, so call `resetTestMocks`
before each test. It needs vitest 5.

```tsx
import { makeSession, navigation, resetTestMocks, setSession } from "@sjolystinnovation/app-kit/testing";

vi.mock("next-auth/react", async () => (await import("@sjolystinnovation/app-kit/testing")).nextAuthMock());
vi.mock("next/navigation", async () => (await import("@sjolystinnovation/app-kit/testing")).nextNavigationMock());

beforeEach(resetTestMocks);

it("sends a user without the role away", () => {
  navigation.pathname = "/no/admin";
  setSession(makeSession({ roles: [] }));
  render(<AdminLayout><p>admin work</p></AdminLayout>);
  expect(navigation.router.replace).toHaveBeenCalledWith("/no");
});

it("sends a signed-out visitor to sign in", async () => {
  setSession(null);
  render(<AdminLayout><p>admin work</p></AdminLayout>);
  await vi.waitFor(() => expect(navigation.router.replace).toHaveBeenCalledWith("/login"));
});
```

- `setSession(session | null | "loading")` and `makeSession({ roles, ...overrides })` set what
  `useSession` returns. They also answer next-auth's session endpoint on `fetch`, which the gates
  ask before a redirect, so a signed-out visitor is redirected once that answer arrives. Wait for the
  redirect with `vi.waitFor`. A test that mocks `fetch` itself answers that endpoint too. `auth.signIn`, `auth.signOut`, `auth.getSession`, and `auth.update` are the
  spies behind next-auth's calls.
- `navigation.pathname`, `navigation.searchParams`, and `navigation.router` feed `usePathname`,
  `useSearchParams`, and `useRouter`.
- `toastMock()` records every toast in `toastSpies`.

## Theming

The components draw every color, corner radius, and label size from theme variables in
`@sjolystinnovation/app-kit/styles.css`, with a light default. Set any of them in the app's own
`@theme` to restyle every component at once, or in a selector such as `.dark` for a scoped theme:

```css
/* src/app/globals.css */
@import "tailwindcss";
@import "@sjolystinnovation/app-kit/styles.css";

@theme {
  --color-alert-error-bg: color-mix(in oklab, var(--color-red-500) 10%, transparent);
  --color-alert-error-text: var(--color-red-400);
  --radius-alert: var(--radius-xl);
  --color-input-focus-ring: var(--color-sky-500);
}
```

| Variable | Default |
| --- | --- |
| `--radius-alert` | `var(--radius-lg)` |
| `--color-alert-error-bg`, `-border`, `-text` | red 50, 200, 700 |
| `--color-alert-success-bg`, `-border`, `-text` | green 50, 200, 700 |
| `--color-alert-info-bg`, `-border`, `-text` | gray 50, 200, 700 |
| `--color-alert-warning-bg`, `-border`, `-text` | amber 50, 200, 900 |
| `--text-field-label`, `--text-field-label--line-height` | `var(--text-sm)` and its line height. Set both together. |
| `--color-field-label-text` | gray 700 |
| `--spacing-field-label` | the gap under the label, `calc(var(--spacing) * 1)` |
| `--color-field-required` | red 600, the asterisk on a required field |
| `--color-field-error` | red 600, the message under a field |
| `--radius-input` | `var(--radius-lg)` |
| `--spacing-input-y` | `calc(var(--spacing) * 2)` |
| `--color-input-bg` | `transparent` |
| `--color-input-border` | gray 300 |
| `--color-input-border-error` | red 400 |
| `--color-input-focus-border` | gray 300 |
| `--color-input-text` | gray 900 |
| `--color-input-placeholder` | gray 400 |
| `--color-input-focus-ring` | `var(--color-primary)` |
| `--input-focus-ring-width` | `2px` |
| `--color-input-toggle` | gray 400, the show password icon |
| `--color-input-toggle-hover` | gray 600 |
| `--color-toggle-on` | `var(--color-primary)`, the track of a `Toggle` that is on |
| `--color-toggle-off` | gray 200, the track of a `Toggle` that is off |
| `--color-toggle-thumb` | white |
| `--text-auth-title`, `--text-auth-title--line-height` | `var(--text-2xl)` and its line height, the title of `LoginPage` and `ResetPasswordFlow` |
| `--font-weight-auth-title` | black |
| `--color-auth-heading` | gray 900 |
| `--color-auth-text` | gray 600, the line under the title and the intro |
| `--color-auth-note` | gray 600, the note that a code was sent |
| `--color-auth-hint` | gray 500, the hint under the password |
| `--color-auth-link`, `-hover` | gray 900, the sign-in links |
| `--font-weight-auth-link` | semibold |
| `--color-admin-title` | gray 900, the title of `AdminShell` |
| `--color-admin-border` | gray 200, the border of `EmailStatsPanel` |
| `--color-admin-tab`, `-hover` | gray 500 and gray 900, the link back in the `AdminShell` breadcrumb, also the periods `EmailStatsPanel` has not picked |
| `--color-admin-tab-active` | gray 900, the current section in the breadcrumb |
| `--color-chart-grid` | gray 200, the scale lines of `StatHistoryChart` |
| `--color-chart-label` | gray 400, the chart's numbers and dates |
| `--color-admin-stat-label` | gray 500, the labels and the waiting text of `EmailStatsPanel` |
| `--color-admin-stat-value` | gray 700, the numbers of `EmailStatsPanel` |
| `--radius-button` | `var(--radius-lg)` |
| `--color-button-primary-bg` | `var(--color-primary)`, also the period `EmailStatsPanel` has picked |
| `--color-button-primary-text` | `var(--color-primary-foreground)` |
| `--color-button-secondary-border` | gray 300 |
| `--color-button-secondary-text` | gray 700 |
| `--color-button-secondary-hover-bg` | gray 50 |
| `--radius-dialog` | `var(--radius-xl)` |
| `--color-dialog-backdrop` | black at 40% |
| `--color-dialog-bg` | white |
| `--color-dialog-title` | gray 900 |
| `--color-dialog-text` | gray 600 |
| `--color-session-banner-bg` | white, the backing behind the `SessionExpiryGuard` banner |
| `--color-state-heading` | gray 900, the heading of an `ErrorState` |
| `--color-state-text` | gray 600, the text of an `ErrorState` or `NotFoundState` |
| `--color-state-code` | gray 900, the code of a `NotFoundState` |
| `--font-state-code` | `inherit`, the font of that code |
| `--color-state-link`, `-hover` | gray 900, the home link |
| `--color-markdown-heading`, `-strong` | gray 900, headings and bold text in `Markdown` |
| `--color-markdown-link` | gray 900 |
| `--color-markdown-link-hover` | gray 600 |
| `--color-markdown-border` | gray 200, rules, quotes, and table lines |
| `--color-markdown-code-bg`, `-code-text` | gray 100, gray 900 |
| `--radius-payment-button` | `var(--radius-button)`, the buttons on a `PaymentReturn` |
| `--color-payment-success`, `-pending`, `-failed` | green 600, amber 500, red 600, the icon on a `PaymentReturn` |
| `--color-payment-title`, `-text`, `-note` | gray 900, 600, 500 |
| `--color-payment-secondary-bg`, `-hover-bg`, `-text` | gray 100, 200, 700, its secondary link |

A default that points at another variable is read once for the whole page. The focus ring and the
primary button point at `--color-primary` and `--color-primary-foreground`. A scoped theme that
changes those also sets `--color-input-focus-ring`, `--color-button-primary-bg`, and
`--color-button-primary-text` in the same selector.

An app that clears a whole Tailwind namespace, such as `--color-*: initial`, clears these variables
with it and has to set the ones it uses itself.

## Requirements

- Next.js 16 and React 19.
- Tailwind CSS 4 for the components. The focus ring and the primary button use the theme's
  `primary` and `primary-foreground` colors, unless you set their own variables.
- TypeScript with `"moduleResolution": "bundler"`. Relative imports in the package are
  extensionless, which `node16` and `nodenext` reject.
- The package has no build output. Your app compiles its source with your own `compilerOptions`,
  and `skipLibCheck` does not exempt it.

## License

[Apache-2.0](https://github.com/sondresjolyst/si-web-packages/blob/main/packages/app-kit/LICENSE) © Sjølyst Innovation AS
