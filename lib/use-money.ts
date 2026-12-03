"use client";

import { useCallback } from "react";
import { format } from "./money";
import { useStore } from "./store";

/** format(cents) with the store's currency, placement and locale. */
export function useMoney() {
  const { settings } = useStore();
  return useCallback((cents: number) => format(cents, settings), [settings]);
}
