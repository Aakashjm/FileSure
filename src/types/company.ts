export const COMPANY_STATUSES = [
  "Active",
  "Amalgamated",
  "Strike Off",
  "Under Liquidation",
] as const;

export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export const STATE_TO_CIN_CODE = {
  "Uttar Pradesh": "UP",
  Delhi: "DL",
  Gujarat: "GJ",
  Rajasthan: "RJ",
  Karnataka: "KA",
  Maharashtra: "MH",
  "West Bengal": "WB",
  "Tamil Nadu": "TN",
  Kerala: "KL",
  Telangana: "TG",
} as const;

export type KnownCompanyState = keyof typeof STATE_TO_CIN_CODE;
export type StateCinCode = (typeof STATE_TO_CIN_CODE)[KnownCompanyState];

export const REQUIRED_CSV_HEADERS = [
  "company_number",
  "name",
  "old_name",
  "state",
  "incorporated",
  "status",
  "paid_up_capital_inr",
] as const;

export type RequiredCsvHeader = (typeof REQUIRED_CSV_HEADERS)[number];

export interface CompanyRecord {
  company_number: string;
  name: string;
  old_name: string | null;
  state: string;
  incorporated: string;
  status: CompanyStatus;
  paid_up_capital_inr: number;
}

export interface CinComponents {
  listing_status: string;
  nic_code: string;
  state_code: string;
  incorporation_year: string;
  company_type_code: string;
  registration_number: string;
}

export interface CinValidationResult {
  valid: boolean;
  length: number;
  components: CinComponents | null;
  errors: string[];
  state_code_matches: boolean | null;
  expected_state_code: string | null;
  year_matches: boolean | null;
  expected_year: string | null;
}

export type ValidationIssueSeverity = "error" | "warning";

export interface ValidationIssue {
  /** 1-indexed CSV row number (header row is 1, first data row is 2). Null for dataset-level issues. */
  row: number | null;
  field: string;
  code: string;
  severity: ValidationIssueSeverity;
  message: string;
  value?: string;
}

export interface RejectedRow {
  row: number;
  raw: Record<string, string>;
  issues: ValidationIssue[];
}

export interface TelanganaValidationSummary {
  total_records: number;
  valid_tg_count: number;
  ts_code_count: number;
  other_code_count: number;
  state_code_distribution: Record<string, number>;
  invalid_rows: number[];
}

export interface CinStructuralSummary {
  total_checked: number;
  structurally_valid: number;
  structurally_invalid: number;
  state_code_mismatches: number;
  year_mismatches: number;
  listing_status_distribution: Record<string, number>;
  company_type_distribution: Record<string, number>;
}

export interface DataIntegrityReport {
  dataset_notice: string;
  expected_row_count: number | null;
  row_count_matches_expected: boolean | null;
  total_rows_loaded: number;
  total_valid_rows: number;
  total_rejected_rows: number;
  duplicate_company_number_count: number;
  duplicate_company_numbers: string[];
  null_old_name_count: number;
  populated_old_name_count: number;
  duplicate_name_group_count: number;
  duplicate_name_rows_count: number;
  duplicate_name_excess_occurrences: number;
  status_distribution: Record<string, number>;
  state_distribution: Record<string, number>;
  incorporation_year_range: {
    min: string | null;
    max: string | null;
  };
  paid_up_capital_inr_range: {
    min: number | null;
    max: number | null;
  };
  cin_validation: CinStructuralSummary;
  telangana_validation: TelanganaValidationSummary;
  warnings: ValidationIssue[];
  errors: ValidationIssue[];
  is_valid: boolean;
}

export interface ValidatedCompaniesResult {
  companies: CompanyRecord[];
  rejectedRows: RejectedRow[];
  report: DataIntegrityReport;
}
