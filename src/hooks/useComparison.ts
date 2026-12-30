"use client";

import { useCallback, useRef, useState } from "react";
import type { CompanyRecord } from "@/types/company";

export const MAX_COMPARISON_COUNT = 3;

export interface ComparisonController {
  selectedCompanies: readonly CompanyRecord[];
  isFull: boolean;
  isOpen: boolean;
  limitMessage: string | null;
  isSelected: (companyNumber: string) => boolean;
  toggleCompany: (company: CompanyRecord) => void;
  removeCompany: (companyNumber: string) => void;
  clearAll: () => void;
  openModal: (trigger: HTMLElement | null) => void;
  closeModal: () => void;
}

/**
 * Manages client-side side-by-side comparison selection (max 3 distinct
 * entities keyed strictly by company_number, never by company name).
 */
export function useComparison(): ComparisonController {
  const [selectedCompanies, setSelectedCompanies] = useState<CompanyRecord[]>(
    [],
  );
  const [isOpen, setIsOpen] = useState(false);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const isSelected = useCallback(
    (companyNumber: string) =>
      selectedCompanies.some((c) => c.company_number === companyNumber),
    [selectedCompanies],
  );

  const toggleCompany = useCallback((company: CompanyRecord) => {
    setSelectedCompanies((prev) => {
      const exists = prev.some(
        (item) => item.company_number === company.company_number,
      );
      if (exists) {
        setLimitMessage(null);
        return prev.filter(
          (item) => item.company_number !== company.company_number,
        );
      }
      if (prev.length >= MAX_COMPARISON_COUNT) {
        setLimitMessage(
          `You can compare up to ${MAX_COMPARISON_COUNT} companies at a time. Remove one to add another.`,
        );
        return prev;
      }
      setLimitMessage(null);
      return [...prev, company];
    });
  }, []);

  const removeCompany = useCallback((companyNumber: string) => {
    setLimitMessage(null);
    setSelectedCompanies((prev) => {
      const next = prev.filter((item) => item.company_number !== companyNumber);
      if (next.length === 0) {
        setIsOpen(false);
      }
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setLimitMessage(null);
    setSelectedCompanies([]);
    setIsOpen(false);
  }, []);

  const openModal = useCallback((trigger: HTMLElement | null) => {
    triggerRef.current = trigger;
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    const returnEl = triggerRef.current;
    setIsOpen(false);
    triggerRef.current = null;
    if (returnEl && returnEl.isConnected) {
      requestAnimationFrame(() => {
        returnEl.focus();
      });
    }
  }, []);

  return {
    selectedCompanies,
    isFull: selectedCompanies.length >= MAX_COMPARISON_COUNT,
    isOpen,
    limitMessage,
    isSelected,
    toggleCompany,
    removeCompany,
    clearAll,
    openModal,
    closeModal,
  };
}
