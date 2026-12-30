import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const root = process.cwd();
const csvPath = path.join(root, "data", "companies.csv");
const reportDir = path.join(root, "reports");
const reportPath = path.join(reportDir, "data-integrity-report.json");

const server = await createServer({
  root,
  logLevel: "error",
  server: { middlewareMode: true },
  appType: "custom",
  resolve: {
    alias: {
      "@": path.join(root, "src"),
      "server-only": path.join(root, "tests", "mocks", "server-only.ts"),
    },
  },
});

try {
  const mod = await server.ssrLoadModule("/src/lib/data/validateCompanies.ts");
  const csvContent = readFileSync(csvPath, "utf8");
  const result = mod.validateCompaniesFromCsv(csvContent, {
    expectedRowCount: mod.EXPECTED_RECORD_COUNT,
  });

  mkdirSync(reportDir, { recursive: true });
  writeFileSync(reportPath, `${JSON.stringify(result.report, null, 2)}\n`, "utf8");

  console.log(`Wrote data integrity report to ${reportPath}`);
  console.log(
    `Loaded: ${result.report.total_rows_loaded} | Valid: ${result.report.total_valid_rows} | Rejected: ${result.report.total_rejected_rows} | is_valid: ${result.report.is_valid}`,
  );

  if (!result.report.is_valid) {
    process.exitCode = 1;
  }
} finally {
  await server.close();
}
