import { describe, expect, it } from "vitest";
import {
  MAX_QUERY_LENGTH,
  applySoftSecondaryExpansions,
  contractLegalStrict,
  normalizeBaseText,
  normalizeForMatching,
  normalizeLegalStrict,
  validateSearchQuery,
} from "@/lib/search/searchNormalize";

describe("searchNormalize", () => {
  it("normalizes case, punctuation, and repeated whitespace conservatively", () => {
    expect(normalizeBaseText("  Indrayani  Packaging (India) Pvt. Ltd.  ")).toBe(
      "indrayani packaging india pvt ltd",
    );
    expect(normalizeBaseText("Alpha & Beta - Co.")).toBe("alpha beta co");
  });

  it("applies bidirectional strict legal equivalences", () => {
    expect(normalizeForMatching("Acme Pvt Ltd")).toBe(
      normalizeForMatching("Acme Private Limited"),
    );
    expect(normalizeForMatching("Alpha Co")).toBe(
      normalizeForMatching("Alpha Company"),
    );
    expect(normalizeForMatching("Beta LLP")).toBe(
      normalizeForMatching("Beta Limited Liability Partnership"),
    );
    expect(contractLegalStrict("acme private limited")).toBe("acme pvt ltd");
    expect(contractLegalStrict("beta limited liability partnership")).toBe("beta llp");
    expect(contractLegalStrict("alpha company")).toBe("alpha co");
  });

  it("does not corrupt words containing abbreviation substrings", () => {
    expect(normalizeLegalStrict("corporate account")).toBe("corporate account");
    expect(applySoftSecondaryExpansions("indrayani biotechnology")).toBeNull();
  });

  it("applies secondary soft expansions only as whole tokens", () => {
    expect(applySoftSecondaryExpansions("acme tech ind private limited")).toBe(
      "acme technologies india private limited",
    );
    expect(applySoftSecondaryExpansions("acme private limited")).toBeNull();
  });

  it("validates empty, whitespace, symbol-only, non-string, and overlong queries", () => {
    expect(validateSearchQuery("")).toMatchObject({ ok: false, code: "EMPTY_QUERY" });
    expect(validateSearchQuery(null)).toMatchObject({ ok: false, code: "EMPTY_QUERY" });
    expect(validateSearchQuery("   \t\n ")).toMatchObject({
      ok: false,
      code: "WHITESPACE_ONLY",
    });
    expect(validateSearchQuery("!!! --- ()")).toMatchObject({
      ok: false,
      code: "SYMBOL_ONLY",
    });
    expect(validateSearchQuery("a".repeat(MAX_QUERY_LENGTH + 1))).toMatchObject({
      ok: false,
      code: "QUERY_TOO_LONG",
    });
    expect(validateSearchQuery("a".repeat(MAX_QUERY_LENGTH))).toMatchObject({
      ok: true,
    });
  });
});
