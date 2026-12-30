import type { MatchReason, SearchFilters, SearchValidationCode } from "@/lib/search/searchTypes";

export type BenchmarkCategory =
  | "exact_current_or_cin"
  | "former_name"
  | "fuzzy_or_abbreviation"
  | "disambiguation"
  | "combined_filter"
  | "boundary_or_validation";

export interface BenchmarkCase {
  id: string;
  category: BenchmarkCategory;
  description: string;
  query: string;
  filters?: SearchFilters;
  expectedKind: "success" | "empty" | "validation_error";
  expectedValidationCode?: SearchValidationCode;
  /** Expected top-1 company_number for success cases. */
  expectedTop1?: string;
  /** Expected matchReason for top-1 result. */
  expectedTop1Reason?: MatchReason;
  /** Ordered prefix (or full expected sequence when exactOrderLengthCheck is true) of company_numbers. */
  expectedOrderedCins?: string[];
  /** When true, filtered/exact result CINs must match expectedOrderedCins strictly with no extra/missing records. */
  strictCinSet?: boolean;
  /** Must include these company_numbers somewhere in the results. */
  mustIncludeCins?: string[];
  /** Must have expandedQueryUsed = true on top-1 result. */
  expectExpandedQuery?: boolean;
  /** Marks labelled typo cases counted in fuzzy top-1 accuracy. */
  isLabelledTypo?: boolean;
}

/**
 * Exactly 30 benchmark cases grounded in data/companies.csv
 * (5 cases per category across 6 required categories).
 */
export const BENCHMARK_CASES: readonly BenchmarkCase[] = [
  // 1. Exact current-name / CIN (5)
  {
    id: "B01",
    category: "exact_current_or_cin",
    description: "Exact uppercase 21-character CIN lookup",
    query: "U63241UP2023PTC100000",
    expectedKind: "success",
    expectedTop1: "U63241UP2023PTC100000",
    expectedTop1Reason: "exact_cin",
    expectedOrderedCins: ["U63241UP2023PTC100000"],
    strictCinSet: true,
  },
  {
    id: "B02",
    category: "exact_current_or_cin",
    description: "Exact Telangana TG CIN lookup in lowercase",
    query: "u16488tg1997ptc100685",
    expectedKind: "success",
    expectedTop1: "U16488TG1997PTC100685",
    expectedTop1Reason: "exact_cin",
    expectedOrderedCins: ["U16488TG1997PTC100685"],
    strictCinSet: true,
  },
  {
    id: "B03",
    category: "exact_current_or_cin",
    description: "Exact unique current name lookup",
    query: "Bluepeak Infra India Limited",
    expectedKind: "success",
    expectedTop1: "U26441RJ1988PLC100137",
    expectedTop1Reason: "exact_current_name",
  },
  {
    id: "B04",
    category: "exact_current_or_cin",
    description: "Exact unique current name with mixed casing and extra whitespace",
    query: "  sahYaDRiya   logistics india private limited  ",
    expectedKind: "success",
    expectedTop1: "U20696TG2013PTC100959",
    expectedTop1Reason: "exact_current_name",
  },
  {
    id: "B05",
    category: "exact_current_or_cin",
    description: "Punctuation normalization matches parenthetical (India) and plain India records",
    query: "Indrayani Packaging (India) Private Limited",
    expectedKind: "success",
    expectedTop1: "U80723TN2002PTC165623",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: ["U80723TN2002PTC165623", "U89691DL2001PTC106302"],
    mustIncludeCins: ["U80723TN2002PTC165623", "U89691DL2001PTC106302"],
  },

  // 2. Former-name (5)
  {
    id: "B06",
    category: "former_name",
    description: "Exact former name lookup (Pvt Ltd)",
    query: "Everline Foods Pvt Ltd",
    expectedKind: "success",
    expectedTop1: "U91543WB1991PTC100411",
    expectedTop1Reason: "exact_former_name",
  },
  {
    id: "B07",
    category: "former_name",
    description: "Exact Telangana TG former-name-only lookup (Pvt Ltd)",
    query: "Everline Trading Pvt Ltd",
    expectedKind: "success",
    expectedTop1: "U27698TG2006PTC141511",
    expectedTop1Reason: "exact_former_name",
  },
  {
    id: "B08",
    category: "former_name",
    description: "3-way duplicate former-name-only group returns Active newest first then Under Liquidation",
    query: "Rangoliya Steels Pvt Ltd",
    expectedKind: "success",
    expectedTop1: "U36548UP1993PTC155348",
    expectedTop1Reason: "exact_former_name",
    expectedOrderedCins: [
      "U36548UP1993PTC155348",
      "U49853GJ1988PTC142196",
      "U15726GJ2024PTC157266",
    ],
    mustIncludeCins: [
      "U36548UP1993PTC155348",
      "U49853GJ1988PTC142196",
      "U15726GJ2024PTC157266",
    ],
  },
  {
    id: "B09",
    category: "former_name",
    description: "Overlap ranks exact current hit above duplicate former hits (Active before Under Liquidation)",
    query: "Lotusfield Healthcare Pvt Ltd",
    expectedKind: "success",
    expectedTop1: "U90022DL2017PTC126578",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: [
      "U90022DL2017PTC126578",
      "U95186RJ1992PTC115207",
      "U60065GJ2012PTC149868",
    ],
    mustIncludeCins: [
      "U90022DL2017PTC126578",
      "U95186RJ1992PTC115207",
      "U60065GJ2012PTC149868",
    ],
  },
  {
    id: "B10",
    category: "former_name",
    description: "Current-name and former-name overlap returns current first and both former hits (incl. TG and Pvt Ltd)",
    query: "Harbourly Electricals Private Limited",
    expectedKind: "success",
    expectedTop1: "U78609RJ2019PTC145210",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: [
      "U78609RJ2019PTC145210",
      "U80635KL2019PTC169733",
      "U16488TG1997PTC100685",
    ],
    mustIncludeCins: [
      "U78609RJ2019PTC145210",
      "U80635KL2019PTC169733",
      "U16488TG1997PTC100685",
    ],
  },

  // 3. Fuzzy / abbreviation (5)
  {
    id: "B11",
    category: "fuzzy_or_abbreviation",
    description: "Strict legal abbreviation Pvt Ltd matches Private Limited records",
    query: "Bluepeak Software India Pvt Ltd",
    expectedKind: "success",
    expectedTop1: "U33447KL1989PTC101507",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: ["U33447KL1989PTC101507", "U26831RJ2022PTC126441"],
    mustIncludeCins: ["U33447KL1989PTC101507", "U26831RJ2022PTC126441"],
  },
  {
    id: "B12",
    category: "fuzzy_or_abbreviation",
    description: "Secondary soft expansion Ind -> India finds Bluepeak Software India",
    query: "Bluepeak Software Ind Pvt Ltd",
    expectedKind: "success",
    expectedTop1: "U33447KL1989PTC101507",
    expectedTop1Reason: "strong_current_name_fuzzy",
    expectExpandedQuery: true,
    mustIncludeCins: ["U33447KL1989PTC101507", "U26831RJ2022PTC126441"],
  },
  {
    id: "B13",
    category: "fuzzy_or_abbreviation",
    description: "Typo in unique current name (Blupeak Infar)",
    query: "Blupeak Infar India Limited",
    expectedKind: "success",
    expectedTop1: "U26441RJ1988PLC100137",
    isLabelledTypo: true,
  },
  {
    id: "B14",
    category: "fuzzy_or_abbreviation",
    description: "Typo in former name (Everlin Fods)",
    query: "Everlin Fods Pvt Ltd",
    expectedKind: "success",
    expectedTop1: "U91543WB1991PTC100411",
    isLabelledTypo: true,
  },
  {
    id: "B15",
    category: "fuzzy_or_abbreviation",
    description: "Typo in current & former overlap (Zephirus Logistcs)",
    query: "Zephirus Logistcs Pvt Ltd",
    expectedKind: "success",
    expectedTop1: "U43191KA2020PTC101644",
    mustIncludeCins: ["U43191KA2020PTC101644", "U57492WB1988PTC158362"],
    isLabelledTypo: true,
  },

  // 4. Disambiguation (5)
  {
    id: "B16",
    category: "disambiguation",
    description: "5-way duplicate current name ranked Active newest first, Amalgamated last",
    query: "Manthan Logistics Private Limited",
    expectedKind: "success",
    expectedTop1: "U10578RJ2006PTC147813",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: [
      "U10578RJ2006PTC147813",
      "U98736TG2000PTC157129",
      "U16488TG1997PTC100685",
      "U41667KA1994PTC104110",
      "U36240MH2012PTC125756",
    ],
    mustIncludeCins: [
      "U10578RJ2006PTC147813",
      "U98736TG2000PTC157129",
      "U16488TG1997PTC100685",
      "U41667KA1994PTC104110",
      "U36240MH2012PTC125756",
    ],
  },
  {
    id: "B17",
    category: "disambiguation",
    description: "5-way duplicate Kaveriya Trading ranked Active newest first then inactive newest first",
    query: "Kaveriya Trading Private Limited",
    expectedKind: "success",
    expectedTop1: "U80190KA2024PTC165760",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: [
      "U80190KA2024PTC165760",
      "U36548UP1993PTC155348",
      "U34950MH2019PTC101370",
      "U66002MH2011PTC161650",
      "U50182KA1985PTC129592",
    ],
  },
  {
    id: "B18",
    category: "disambiguation",
    description: "5-way duplicate Devgiri Chemicals ranked deterministically",
    query: "Devgiri Chemicals Private Limited",
    expectedKind: "success",
    expectedTop1: "U82121TN2018PTC174117",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: [
      "U82121TN2018PTC174117",
      "U52469TN2007PTC116303",
      "U97758MH2006PTC122331",
      "U53599GJ2003PTC105617",
      "U99128UP1986PTC150553",
    ],
  },
  {
    id: "B19",
    category: "disambiguation",
    description: "4-way overlap Indrayani Healthcare: 2 current before 2 former",
    query: "Indrayani Healthcare Private Limited",
    expectedKind: "success",
    expectedTop1: "U76948MH1992PTC107398",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: [
      "U76948MH1992PTC107398",
      "U85430KL1987PTC142059",
      "U24017WB2005PTC127948",
      "U28050GJ2000PTC178227",
    ],
  },
  {
    id: "B20",
    category: "disambiguation",
    description: "4-way Active Yashodeep Agro disambiguated by incorporation date descending",
    query: "Yashodeep Agro Private Limited",
    expectedKind: "success",
    expectedTop1: "U49764DL2015PTC170829",
    expectedTop1Reason: "exact_current_name",
    expectedOrderedCins: [
      "U49764DL2015PTC170829",
      "U80156RJ2000PTC102055",
      "U88446RJ1997PTC180419",
      "U20269DL1985PTC126715",
    ],
  },

  // 5. Combined-filter scenarios (5)
  {
    id: "B21",
    category: "combined_filter",
    description: "Same name + state + status in Telangana Active retains both entities",
    query: "Manthan Logistics Private Limited",
    filters: { state: "Telangana", status: "Active" },
    expectedKind: "success",
    expectedTop1: "U98736TG2000PTC157129",
    expectedOrderedCins: ["U98736TG2000PTC157129", "U16488TG1997PTC100685"],
    strictCinSet: true,
  },
  {
    id: "B22",
    category: "combined_filter",
    description: "Same name + state + status in Tamil Nadu Active retains both entities",
    query: "Devgiri Chemicals Private Limited",
    filters: { state: "Tamil Nadu", status: "Active" },
    expectedKind: "success",
    expectedTop1: "U82121TN2018PTC174117",
    expectedOrderedCins: ["U82121TN2018PTC174117", "U52469TN2007PTC116303"],
    strictCinSet: true,
  },
  {
    id: "B23",
    category: "combined_filter",
    description: "Overlap query filtered to Telangana Active surfaces former-name match",
    query: "Harbourly Electricals Private Limited",
    filters: { state: "Telangana", status: "Active" },
    expectedKind: "success",
    expectedTop1: "U16488TG1997PTC100685",
    expectedTop1Reason: "exact_former_name",
    expectedOrderedCins: ["U16488TG1997PTC100685"],
    strictCinSet: true,
  },
  {
    id: "B24",
    category: "combined_filter",
    description: "Duplicate current name filtered to Maharashtra Strike Off",
    query: "Kaveriya Trading Private Limited",
    filters: { state: "Maharashtra", status: "Strike Off" },
    expectedKind: "success",
    expectedTop1: "U34950MH2019PTC101370",
    expectedOrderedCins: ["U34950MH2019PTC101370"],
    strictCinSet: true,
  },
  {
    id: "B25",
    category: "combined_filter",
    description: "Former-name overlap filtered to Gujarat Under Liquidation",
    query: "Indrayani Healthcare Private Limited",
    filters: { state: "Gujarat", status: "Under Liquidation" },
    expectedKind: "success",
    expectedTop1: "U28050GJ2000PTC178227",
    expectedTop1Reason: "exact_former_name",
    expectedOrderedCins: ["U28050GJ2000PTC178227"],
    strictCinSet: true,
  },

  // 6. Boundary / validation (5)
  {
    id: "B26",
    category: "boundary_or_validation",
    description: "Empty query returns controlled validation error",
    query: "",
    expectedKind: "validation_error",
    expectedValidationCode: "EMPTY_QUERY",
  },
  {
    id: "B27",
    category: "boundary_or_validation",
    description: "Whitespace-only query returns controlled validation error",
    query: "   \t\n  ",
    expectedKind: "validation_error",
    expectedValidationCode: "WHITESPACE_ONLY",
  },
  {
    id: "B28",
    category: "boundary_or_validation",
    description: "Symbol-only query returns controlled validation error",
    query: "!!! () ---",
    expectedKind: "validation_error",
    expectedValidationCode: "SYMBOL_ONLY",
  },
  {
    id: "B29",
    category: "boundary_or_validation",
    description: "Query longer than 100 characters is rejected",
    query: "A".repeat(101),
    expectedKind: "validation_error",
    expectedValidationCode: "QUERY_TOO_LONG",
  },
  {
    id: "B30",
    category: "boundary_or_validation",
    description: "Malformed Telangana legacy TS CIN is rejected without matching TG record",
    query: "U16488TS1997PTC100685",
    expectedKind: "validation_error",
    expectedValidationCode: "MALFORMED_CIN",
  },
];

/**
 * Additional labelled typo benchmark cases used strictly to measure fuzzy
 * top-1 accuracy robustly across both current and former names.
 */
export const LABELLED_TYPO_CASES: ReadonlyArray<{
  id: string;
  query: string;
  expectedTop1: string;
  note: string;
}> = [
  { id: "T01", query: "Blupeak Infar India Limited", expectedTop1: "U26441RJ1988PLC100137", note: "Current name double typo" },
  { id: "T02", query: "Everlin Fods Pvt Ltd", expectedTop1: "U91543WB1991PTC100411", note: "Former name double typo" },
  { id: "T03", query: "Zephirus Logistcs Pvt Ltd", expectedTop1: "U43191KA2020PTC101644", note: "Current/former overlap typo" },
  { id: "T04", query: "Sahyadrya Logistcs India Pvt Ltd", expectedTop1: "U20696TG2013PTC100959", note: "Telangana current name typo" },
  { id: "T05", query: "Everlin Tradng Pvt Ltd", expectedTop1: "U27698TG2006PTC141511", note: "Telangana former-name-only typo" },
  { id: "T06", query: "Kaveriya Tradng India Pvt Ltd", expectedTop1: "U63583TN2003PTC100274", note: "Unique current name typo" },
  { id: "T07", query: "Bluepek Chemcials Pvt Ltd", expectedTop1: "U61825MH1991PTC101233", note: "Transposition + omission" },
  { id: "T08", query: "Chandka Textles Pvt Ltd", expectedTop1: "U48131KA2018PTC181652", note: "Omitted vowels; newest Active duplicate wins" },
  { id: "T09", query: "Westbroke Foods Ltd", expectedTop1: "U42723KL2017PTC114385", note: "Single-letter omission" },
  { id: "T10", query: "Manthn Steels India Ltd", expectedTop1: "U87474KA2021PLC101918", note: "Omitted vowel in PLC" },
];
