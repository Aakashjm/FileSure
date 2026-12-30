import { describe, expect, it } from "vitest";
import {
  createDidYouMeanIndex,
  getDidYouMeanSuggestion,
} from "@/lib/search/didYouMean";

describe("didYouMean", () => {
  const index = createDidYouMeanIndex([
    {
      original: "Bluepeak Infra India Limited",
      normalized: "bluepeak infra india limited",
      core: "bluepeak infra india",
      source: "name",
    },
    {
      original: "Everline Foods Pvt Ltd",
      normalized: "everline foods private limited",
      core: "everline foods",
      source: "old_name",
    },
  ]);

  it("suggests a close alternative when no exact match exists", () => {
    const suggestion = getDidYouMeanSuggestion({
      index,
      normalizedQuery: "bluepek infra inda limited",
      coreQuery: "bluepek infra inda",
      hasExactMatch: false,
    });
    expect(suggestion).not.toBeNull();
    expect(suggestion?.suggestion).toBe("Bluepeak Infra India Limited");
    expect(suggestion?.source).toBe("name");
  });

  it("returns null when an exact match already exists", () => {
    const suggestion = getDidYouMeanSuggestion({
      index,
      normalizedQuery: "bluepek infra inda limited",
      coreQuery: "bluepek infra inda",
      hasExactMatch: true,
    });
    expect(suggestion).toBeNull();
  });

  it("returns null for unrelated gibberish", () => {
    const suggestion = getDidYouMeanSuggestion({
      index,
      normalizedQuery: "zxqvjklwqp mnbvcxz",
      coreQuery: "zxqvjklwqp mnbvcxz",
      hasExactMatch: false,
    });
    expect(suggestion).toBeNull();
  });

  it("returns null when candidate normalized text equals the query", () => {
    const suggestion = getDidYouMeanSuggestion({
      index,
      normalizedQuery: "bluepeak infra india limited",
      coreQuery: "bluepeak infra india",
      hasExactMatch: false,
    });
    expect(suggestion).toBeNull();
  });
});
