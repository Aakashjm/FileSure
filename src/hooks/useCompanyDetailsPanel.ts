"use client";

import { useCallback, useRef, useState } from "react";
import type { DisplayCompanyResult } from "@/types/searchUi";

export interface CompanyDetailsPanelController {
  selectedResult: DisplayCompanyResult | null;
  openPanel: (result: DisplayCompanyResult, trigger: HTMLElement | null) => void;
  closePanel: () => void;
}

/**
 * Manages open/close state for the Company Details slide-over panel without
 * mutating URL state, search state, or scroll position, and restores keyboard
 * focus to the triggering element when closed.
 */
export function useCompanyDetailsPanel(): CompanyDetailsPanelController {
  const [selectedResult, setSelectedResult] =
    useState<DisplayCompanyResult | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const openPanel = useCallback(
    (result: DisplayCompanyResult, trigger: HTMLElement | null) => {
      triggerRef.current = trigger;
      setSelectedResult(result);
    },
    [],
  );

  const closePanel = useCallback(() => {
    const returnFocusEl = triggerRef.current;
    setSelectedResult(null);
    triggerRef.current = null;

    if (returnFocusEl && returnFocusEl.isConnected) {
      requestAnimationFrame(() => {
        returnFocusEl.focus();
      });
    }
  }, []);

  return {
    selectedResult,
    openPanel,
    closePanel,
  };
}
