import path from "node:path";
import { createServer } from "vite";

const root = process.cwd();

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
  const { loadCompanies } = await server.ssrLoadModule("/src/lib/data/loadCompanies.ts");
  const { createCompanySearchIndex, searchCompaniesWithIndex, FUSE_SEARCH_CONFIG } =
    await server.ssrLoadModule("/src/lib/search/searchCompanies.ts");
  const { STRONG_FUZZY_MAX_SCORE, POSSIBLE_FUZZY_MAX_SCORE } =
    await server.ssrLoadModule("/src/lib/search/matchHelpers.ts");
  const { DID_YOU_MEAN_MAX_SCORE } =
    await server.ssrLoadModule("/src/lib/search/didYouMean.ts");
  const { BENCHMARK_CASES, LABELLED_TYPO_CASES } =
    await server.ssrLoadModule("/tests/benchmark/benchmarkCases.ts");

  const { companies } = loadCompanies();
  const index = createCompanySearchIndex(companies);

  let passed = 0;
  let failed = 0;
  const failures = [];

  for (const tc of BENCHMARK_CASES) {
    const outcome = searchCompaniesWithIndex(index, tc.query, tc.filters);
    const errors = [];

    if (outcome.kind !== tc.expectedKind) {
      errors.push(`expected kind="${tc.expectedKind}", got "${outcome.kind}"`);
    } else if (outcome.kind === "validation_error") {
      if (tc.expectedValidationCode && outcome.code !== tc.expectedValidationCode) {
        errors.push(`expected code="${tc.expectedValidationCode}", got "${outcome.code}"`);
      }
    } else if (outcome.kind === "success") {
      const top1 = outcome.results[0];
      const resultCins = outcome.results.map((r) => r.company.company_number);

      if (tc.expectedTop1 && top1?.company.company_number !== tc.expectedTop1) {
        errors.push(
          `expected top1="${tc.expectedTop1}", got "${top1?.company.company_number}" (reason=${top1?.matchReason}, score=${top1?.fuseScore})`,
        );
      }
      if (tc.expectedTop1Reason && top1?.matchReason !== tc.expectedTop1Reason) {
        errors.push(
          `expected top1 reason="${tc.expectedTop1Reason}", got "${top1?.matchReason}"`,
        );
      }
      if (tc.expectExpandedQuery && !top1?.expandedQueryUsed) {
        errors.push("expected top1 expandedQueryUsed=true");
      }
      if (tc.expectedOrderedCins) {
        const slice = resultCins.slice(0, tc.expectedOrderedCins.length);
        if (JSON.stringify(slice) !== JSON.stringify(tc.expectedOrderedCins)) {
          errors.push(
            `expected ordered prefix ${JSON.stringify(tc.expectedOrderedCins)}, got ${JSON.stringify(slice)}`,
          );
        }
      }
      if (tc.strictCinSet && tc.expectedOrderedCins) {
        if (JSON.stringify(resultCins) !== JSON.stringify(tc.expectedOrderedCins)) {
          errors.push(
            `expected exact CIN list ${JSON.stringify(tc.expectedOrderedCins)}, got ${JSON.stringify(resultCins)}`,
          );
        }
      }
      if (tc.mustIncludeCins) {
        for (const cin of tc.mustIncludeCins) {
          if (!resultCins.includes(cin)) {
            errors.push(`missing expected CIN "${cin}"`);
          }
        }
      }
    }

    if (errors.length === 0) {
      passed += 1;
      const topSummary =
        outcome.kind === "success"
          ? `top1=${outcome.results[0].company.company_number} (${outcome.results[0].matchReason}, score=${outcome.results[0].fuseScore ?? "n/a"}, total=${outcome.totalMatches})`
          : outcome.kind === "validation_error"
            ? `code=${outcome.code}`
            : `empty (dym=${outcome.didYouMean?.suggestion ?? "none"})`;
      console.log(`PASS ${tc.id} [${tc.category}] ${topSummary}`);
    } else {
      failed += 1;
      failures.push({ id: tc.id, query: tc.query, errors });
      console.log(`FAIL ${tc.id} [${tc.category}] ${errors.join("; ")}`);
    }
  }

  let typoHits = 0;
  console.log("\n=== LABELLED FUZZY TYPO ACCURACY ===");
  for (const typo of LABELLED_TYPO_CASES) {
    const outcome = searchCompaniesWithIndex(index, typo.query);
    const top1 = outcome.kind === "success" ? outcome.results[0] : null;
    const hit = top1?.company.company_number === typo.expectedTop1;
    if (hit) typoHits += 1;
    console.log(
      `${hit ? "PASS" : "FAIL"} ${typo.id} "${typo.query}" -> ${top1?.company.company_number ?? "NONE"} (expected ${typo.expectedTop1}, reason=${top1?.matchReason ?? "n/a"}, score=${top1?.fuseScore ?? "n/a"})`,
    );
  }

  const typoAccuracy = (typoHits / LABELLED_TYPO_CASES.length) * 100;
  console.log("\n=== THRESHOLDS & SUMMARY ===");
  console.log(
    JSON.stringify(
      {
        fuseConfig: FUSE_SEARCH_CONFIG,
        strongFuzzyMaxScore: STRONG_FUZZY_MAX_SCORE,
        possibleFuzzyMaxScore: POSSIBLE_FUZZY_MAX_SCORE,
        didYouMeanMaxScore: DID_YOU_MEAN_MAX_SCORE,
        benchmarkPassed: passed,
        benchmarkFailed: failed,
        benchmarkTotal: BENCHMARK_CASES.length,
        typoHits,
        typoTotal: LABELLED_TYPO_CASES.length,
        typoTop1AccuracyPct: typoAccuracy,
      },
      null,
      2,
    ),
  );

  if (failed > 0 || typoAccuracy < 90) {
    process.exitCode = 1;
  }
} finally {
  await server.close();
}
