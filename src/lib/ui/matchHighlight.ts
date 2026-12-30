import type { MatchReason } from "@/lib/search/searchTypes";

export interface HighlightSegment {
  text: string;
  matched: boolean;
}

const LEGAL_STOP_WORDS = new Set<string>([
  "private",
  "limited",
  "pvt",
  "ltd",
  "co",
  "company",
  "llp",
  "liability",
  "partnership",
  "and",
  "the",
  "of",
]);

function extractHighlightTokens(query: string): string[] {
  const rawTokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);

  if (rawTokens.length === 0) return [];

  const meaningful = rawTokens.filter((token) => !LEGAL_STOP_WORDS.has(token));
  const chosen = meaningful.length > 0 ? meaningful : rawTokens;

  // Deduplicate and sort longest-first so longer matches take precedence.
  return Array.from(new Set(chosen)).sort((a, b) => b.length - a.length);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mergeRanges(
  ranges: Array<[number, number]>,
): Array<[number, number]> {
  if (ranges.length <= 1) return ranges;
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [sorted[0]!];

  for (let i = 1; i < sorted.length; i += 1) {
    const [start, end] = sorted[i]!;
    const prev = merged[merged.length - 1]!;
    if (start <= prev[1]) {
      prev[1] = Math.max(prev[1], end);
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}

/**
 * Safely computes highlight segments for React rendering without HTML injection.
 * Only highlights meaningful whole-token or prefix matches of >= 3 chars (exact
 * whole-token for 2-char tokens) to avoid noisy unrelated substring highlights.
 */
export function getHighlightSegments(
  text: string,
  query: string,
): HighlightSegment[] {
  if (!text || !query.trim()) {
    return [{ text, matched: false }];
  }

  const tokens = extractHighlightTokens(query);
  if (tokens.length === 0) {
    return [{ text, matched: false }];
  }

  const ranges: Array<[number, number]> = [];
  for (const token of tokens) {
    const escaped = escapeRegExp(token);
    // Exact word match for short tokens (2 chars); word-start prefix match for >= 3 chars.
    const pattern =
      token.length <= 2
        ? new RegExp(`\\b${escaped}\\b`, "gi")
        : new RegExp(`\\b${escaped}`, "gi");

    let match: RegExpExecArray | null = pattern.exec(text);
    while (match !== null) {
      ranges.push([match.index, match.index + match[0].length]);
      if (match[0].length === 0) break;
      match = pattern.exec(text);
    }
  }

  if (ranges.length === 0) {
    return [{ text, matched: false }];
  }

  const merged = mergeRanges(ranges);
  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), matched: false });
    }
    segments.push({ text: text.slice(start, end), matched: true });
    cursor = end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), matched: false });
  }

  return segments;
}

export function isCurrentNameMatchReason(reason: MatchReason | null): boolean {
  return (
    reason === "exact_current_name" ||
    reason === "strong_current_name_fuzzy" ||
    reason === "possible_current_name"
  );
}

export function isFormerNameMatchReason(reason: MatchReason | null): boolean {
  return (
    reason === "exact_former_name" ||
    reason === "strong_former_name_fuzzy" ||
    reason === "possible_former_name"
  );
}

export function getMatchDiagnosticExplanation(params: {
  matchReason: MatchReason;
  expandedQueryUsed: boolean;
  fuseScore: number | null;
}): string {
  const baseByReason: Record<MatchReason, string> = {
    exact_cin: "Exact match against the 21-character company number (CIN).",
    exact_current_name:
      "Exact match against the company's current registered name (after case, punctuation, and legal-abbreviation normalization).",
    exact_former_name:
      "Exact match against the company's former registered name (after case, punctuation, and legal-abbreviation normalization).",
    strong_current_name_fuzzy:
      "Strong fuzzy match against the company's current name.",
    strong_former_name_fuzzy:
      "Strong fuzzy match against the company's former name.",
    possible_current_name:
      "Possible fuzzy match against the company's current name.",
    possible_former_name:
      "Possible fuzzy match against the company's former name.",
  };

  const parts = [baseByReason[params.matchReason]];
  if (params.expandedQueryUsed) {
    parts.push("A secondary abbreviation expansion (e.g., Ind → India or Tech → Technologies) contributed to this match.");
  }
  if (params.fuseScore !== null) {
    parts.push(
      `Fuse ranking score: ${params.fuseScore.toFixed(3)} (lower is closer; this is a ranking distance, not a percentage).`,
    );
  }
  return parts.join(" ");
}
