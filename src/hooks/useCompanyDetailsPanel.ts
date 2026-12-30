"use client";

import { useCallback, useRef, useState } from "react";
import type { DisplayCompanyResult } from "@/types/searchUi";

export interface CompanyDetailsPanelController {
  selectedResult: DisplayCompanyResult | null;
  lastSelectedCompanyNumber: string | null;
  openPanel: (result: DisplayCompanyResult, trigger: HTMLElement | null) => void;
  closePanel: () => void;
}

/**
 * Manages open/close state for the Company Details modal without mutating
 * URL state, search state, or scroll position, tracks the last-selected CIN
 * for persistent row highlighting, and restores keyboard focus on close.
 */
export function useCompanyDetailsPanel(): CompanyDetailsPanelController {
  const [selectedResult, setSelectedResult] =
    useState<DisplayCompanyResult | null>(null);
  const [lastSelectedCompanyNumber, setLastSelectedCompanyNumber] = useState<
    string | null
  >(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const openPanel = useCallback(
    (result: DisplayCompanyResult, trigger: HTMLElement | null) => {
      triggerRef.current = trigger;
      setLastSelectedCompanyNumber(result.company.company_number);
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
    lastSelectedCompanyNumber,
    openPanel,
    closePanel,
  };
}
