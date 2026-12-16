"use client";

import { createContext } from "react";
import { DEFAULT_AUTH_BASE_PATH } from "../serverSession";

/** next-auth's base path, as `AppSessionProvider` was given it. */
export const AuthBasePathContext = createContext(DEFAULT_AUTH_BASE_PATH);
