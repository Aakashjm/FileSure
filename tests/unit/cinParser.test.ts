import { describe, expect, it } from "vitest";
import { parseCinQuery } from "@/lib/cin/cinParser";

describe("parseCinQuery", () => {
  it("accepts valid 21-character CINs including lowercase and Telangana TG", () => {
    const up = parseCinQuery("U63241UP2023PTC100000");
    expect(up.classification).toBe("valid_cin");
    expect(up.normalizedCandidate).toBe("U63241UP2023PTC100000");
    expect(up.components?.state_code).toBe("UP");

    const tg = parseCinQuery("  u16488tg1997ptc100685 ");
    expect(tg.classification).toBe("valid_cin");
    expect(tg.normalizedCandidate).toBe("U16488TG1997PTC100685");
    expect(tg.components?.state_code).toBe("TG");

    const listed = parseCinQuery("L12345MH1995PLC012345");
    expect(listed.classification).toBe("valid_cin");
    expect(listed.components?.listing_status).toBe("L");
  });

  it("rejects synthetic malformed CINs without inventing anatomy", () => {
    const malformedInputs = [
      "U63241UP2023PTC10000", // 20 chars
      "U63241UP2023PTC1000000", // 22 chars
      "X63241UP2023PTC100000", // invalid listing char
      "U63241UP2023XYZ100000", // unknown company type code
      "U63241UP202XPTC100000", // bad year
      "U63241UP2023PTC10000A", // bad sequence suffix
      "U63241-UP-2023-PTC-100000", // stray separators
      "U16488TS1997PTC100685", // legacy TS instead of TG
    ];

    for (const input of malformedInputs) {
      const parsed = parseCinQuery(input);
      expect(parsed.classification, `Expected ${input} to be malformed_cin`).toBe(
        "malformed_cin",
      );
      expect(parsed.components).toBeNull();
      expect(parsed.errors.length).toBeGreaterThan(0);
    }

    const tsParsed = parseCinQuery("U16488TS1997PTC100685");
    expect(tsParsed.errors.join(" ")).toContain("TG");
  });

  it("classifies normal company names as not_cin", () => {
    expect(parseCinQuery("Manthan Logistics Private Limited").classification).toBe(
      "not_cin",
    );
    expect(parseCinQuery("Everline").classification).toBe("not_cin");
  });
});
