import type { CompanyStatus } from "@/types/company";
import type { ConfidenceLabel, MatchReason } from "@/lib/search/searchTypes";
import type { SortOption } from "@/types/searchUi";

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const MONTH_ABBREVS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats an integer INR amount using Indian numbering (e.g., ₹1,42,00,000).
 */
export function formatInrCurrency(amount: number): string {
  return INR_FORMATTER.format(amount);
}

/**
 * Deterministically formats an ISO YYYY-MM-DD date without timezone shifts
 * (e.g., "2023-07-22" -> "22 Jul 2023").
 */
export function formatIncorporationDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = match[1]!;
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthLabel = MONTH_ABBREVS[monthIndex];
  if (!monthLabel) return isoDate;
  return `${day} ${monthLabel} ${year}`;
}

export function getMatchReasonLabel(reason: MatchReason): string {
  switch (reason) {
    case "exact_cin":
      return "Exact CIN";
    case "exact_current_name":
      return "Exact name";
    case "exact_former_name":
      return "Former name";
    case "strong_current_name_fuzzy":
      return "Close match";
    case "strong_former_name_fuzzy":
      return "Close former name";
    case "possible_current_name":
      return "Possible match";
    case "possible_former_name":
      return "Possible former name";
  }
}

export function getConfidenceStyles(confidence: ConfidenceLabel): string {
  switch (confidence) {
    case "Exact":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "Strong":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "Possible":
      return "bg-slate-100 text-slate-700 border-slate-300";
  }
}

export function getStatusStyles(status: CompanyStatus): string {
  switch (status) {
    case "Active":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "Amalgamated":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "Strike Off":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Under Liquidation":
      return "bg-rose-50 text-rose-800 border-rose-200";
  }
}

export const SORT_OPTION_LABELS: Record<SortOption, string> = {
  relevance: "Relevance (default)",
  name_asc: "Name (A–Z)",
  name_desc: "Name (Z–A)",
  incorporated_desc: "Newest incorporated",
  incorporated_asc: "Oldest incorporated",
};
