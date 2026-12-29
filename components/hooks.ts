"use client";

import { useSyncExternalStore } from "react";
import { getDraft, subscribeDraft } from "@/lib/data/draft";
import { isLoggedIn, subscribeSession } from "@/lib/data/session";
import { getState, subscribe } from "@/lib/data/store";

/** Null mientras la página no está en el navegador. */
export const useStore = () => useSyncExternalStore(subscribe, getState, () => null);

export const useDraft = () => useSyncExternalStore(subscribeDraft, getDraft, () => undefined);

export const useSession = () => useSyncExternalStore(subscribeSession, isLoggedIn, () => undefined);
