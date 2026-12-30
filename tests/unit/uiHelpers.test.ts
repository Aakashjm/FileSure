import { describe, expect, it } from "vitest";
import {
  formatIncorporationDate,
  formatInrCurrency,
  getMatchReasonLabel,
} from "@/lib/ui/formatters";
import {
  buildSearchQueryString,
  parseUrlSearchState,
} from "@/lib/ui/searchParams";

describe("UI formatters", () => {
  it("formats INR paid-up capital using Indian digit grouping", () => {
    expect(formatInrCurrency(14200000)).toBe("₹1,42,00,000");
    expect(formatInrCurrency(200000)).toBe("₹2,00,000");
    expect(formatInrCurrency(0)).toBe("₹0");
  });

  it("formats ISO incorporation dates deterministically without timezone shift", () => {
    expect(formatIncorporationDate("2023-07-22")).toBe("22 Jul 2023");
    expect(formatIncorporationDate("1985-01-05")).toBe("5 Jan 1985");
    expect(formatIncorporationDate("invalid")).toBe("invalid");
  });

  it("returns readable labels for every match reason", () => {
    expect(getMatchReasonLabel("exact_cin")).toBe("Exact CIN");
    expect(getMatchReasonLabel("exact_current_name")).toBe("Exact name");
    expect(getMatchReasonLabel("exact_former_name")).toBe("Former name");
    expect(getMatchReasonLabel("strong_current_name_fuzzy")).toBe("Close match");
    expect(getMatchReasonLabel("possible_former_name")).toBe("Possible former name");
  });
});

describe("URL search state helpers", () => {
  it("omits empty and default values when serializing query strings", () => {
    expect(
      buildSearchQueryString({
        q: "",
        state: "",
        status: "",
        sort: "relevance",
      }),
    ).toBe("");

    expect(
      buildSearchQueryString({
        q: "Manthan Logistics",
        state: "Telangana",
        status: "Active",
        sort: "incorporated_desc",
      }),
    ).toBe("q=Manthan+Logistics&state=Telangana&status=Active&sort=incorporated_desc");
  });

  it("parses valid and invalid URL parameters safely", () => {
    const valid = parseUrlSearchState(
      new URLSearchParams("q=Bluepeak&state=Kerala&status=Active&sort=name_asc"),
    );
    expect(valid.hasInvalidSort).toBe(false);
    expect(valid.state).toEqual({
      q: "Bluepeak",
      state: "Kerala",
      status: "Active",
      sort: "name_asc",
    });

    const invalidSort = parseUrlSearchState({
      q: ["Everline", "Ignored"],
      state: "Telangana",
      sort: "bogus",
    });
    expect(invalidSort.hasInvalidSort).toBe(true);
    expect(invalidSort.rawSort).toBe("bogus");
    expect(invalidSort.state.q).toBe("Everline");
    expect(invalidSort.state.sort).toBe("relevance");
  });
});
