import { describe, expect, it } from "vitest";
import {
  getHighlightSegments,
  getMatchDiagnosticExplanation,
  isCurrentNameMatchReason,
  isFormerNameMatchReason,
} from "@/lib/ui/matchHighlight";

describe("matchHighlight & diagnostics", () => {
  it("highlights meaningful tokens in current and former names without legal filler noise", () => {
    const segments = getHighlightSegments(
      "Harbourly Electricals Private Limited",
      "Harbourly Electricals Pvt Ltd",
    );
    expect(segments.filter((s) => s.matched).map((s) => s.text)).toEqual([
      "Harbourly",
      "Electricals",
    ]);

    const formerSegments = getHighlightSegments(
      "Everline Foods Pvt Ltd",
      "Everline Foods",
    );
    expect(formerSegments.filter((s) => s.matched).map((s) => s.text)).toEqual([
      "Everline",
      "Foods",
    ]);
  });

  it("does not throw or inject HTML on regex metacharacters or script-like input", () => {
    const segments = getHighlightSegments(
      "Alpha (India) <script>alert(1)</script> Private Limited",
      "(India) [.*+?] <script>",
    );
    expect(segments.some((s) => s.matched && s.text === "India")).toBe(true);
    expect(segments.map((s) => s.text).join("")).toBe(
      "Alpha (India) <script>alert(1)</script> Private Limited",
    );
  });

  it("does not falsely highlight short unrelated substrings", () => {
    const segments = getHighlightSegments(
      "Indrayani Healthcare Private Limited",
      "a",
    );
    expect(segments).toEqual([
      { text: "Indrayani Healthcare Private Limited", matched: false },
    ]);
  });

  it("distinguishes current-name vs former-name match reasons and explains Fuse scores without percentages", () => {
    expect(isCurrentNameMatchReason("exact_current_name")).toBe(true);
    expect(isCurrentNameMatchReason("exact_former_name")).toBe(false);
    expect(isFormerNameMatchReason("exact_former_name")).toBe(true);

    const exactText = getMatchDiagnosticExplanation({
      matchReason: "exact_former_name",
      expandedQueryUsed: false,
      fuseScore: null,
    });
    expect(exactText).toContain("former registered name");
    expect(exactText).not.toContain("%");

    const fuzzyText = getMatchDiagnosticExplanation({
      matchReason: "strong_current_name_fuzzy",
      expandedQueryUsed: true,
      fuseScore: 0.178,
    });
    expect(fuzzyText).toContain("current name");
    expect(fuzzyText).toContain("0.178");
    expect(fuzzyText).toContain("not a percentage");
    expect(fuzzyText).not.toContain("%");
  });
});
