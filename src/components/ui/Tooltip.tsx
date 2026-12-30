"use client";

import { useId, useRef, useState } from "react";
import { Info } from "lucide-react";

interface TooltipProps {
  label: string;
  content: string;
  /** Optional controlled open state when the tooltip content is positioned outside the trigger row. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Optional stable ID matching an externally rendered role="tooltip" element. */
  tooltipId?: string;
  /** When false, suppresses the default floating bubble so callers can render the tooltip below a full row. */
  renderBubble?: boolean;
}

/**
 * Keyboard- and pointer-accessible plain-language tooltip trigger.
 * Opens on hover, focus, or click and dismisses cleanly on Escape or blur.
 * Guards against the initial hover/focus event causing a cold click to
 * immediately toggle the tooltip closed.
 */
export function Tooltip({
  label,
  content,
  open,
  onOpenChange,
  tooltipId,
  renderBubble = true,
}: TooltipProps) {
  const generatedId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const autoOpenedRef = useRef(false);
  const suppressedHoverRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : uncontrolledOpen;
  const resolvedId = tooltipId ?? generatedId;

  const setOpen = (next: boolean) => {
    if (!isControlled) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => {
        // Ignore phantom mouseenter fired by layout/scroll shift right after Escape or click-close.
        if (suppressedHoverRef.current) return;
        if (!isOpen) {
          autoOpenedRef.current = true;
          setOpen(true);
        }
      }}
      onMouseLeave={() => {
        suppressedHoverRef.current = false;
        // Keep the tooltip open if the trigger holds focus (e.g. cold click or
        // when modal scrollIntoView moves the trigger away from the pointer).
        if (document.activeElement === buttonRef.current) {
          return;
        }
        autoOpenedRef.current = false;
        setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-describedby={isOpen ? resolvedId : undefined}
        aria-expanded={isOpen}
        onFocus={() => {
          if (suppressedHoverRef.current) return;
          if (!isOpen) {
            autoOpenedRef.current = true;
            setOpen(true);
          }
        }}
        onBlur={() => {
          suppressedHoverRef.current = false;
          autoOpenedRef.current = false;
          setOpen(false);
        }}
        onClick={() => {
          if (autoOpenedRef.current) {
            // Consume the preceding hover/focus auto-open so a cold click leaves the tooltip open.
            autoOpenedRef.current = false;
            suppressedHoverRef.current = false;
            setOpen(true);
            return;
          }
          const next = !isOpen;
          suppressedHoverRef.current = !next;
          setOpen(next);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && isOpen) {
            e.preventDefault();
            e.stopPropagation();
            autoOpenedRef.current = false;
            suppressedHoverRef.current = true;
            setOpen(false);
          }
        }}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {renderBubble && isOpen && (
        <span
          id={resolvedId}
          role="tooltip"
          className="absolute top-full left-0 z-50 mt-2 w-64 max-w-[calc(100vw-3rem)] rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs leading-relaxed font-normal text-slate-100 shadow-lg"
        >
          {content}
        </span>
      )}
    </span>
  );
}
