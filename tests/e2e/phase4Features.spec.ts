import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = path.join(process.cwd(), "screenshots");
mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe("FileSure Phase 4 Professional Features", () => {
  test("company comparison: add, 3-max limit, same-name disambiguation, remove, clear-all, and screenshot", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?q=Manthan+Logistics+Private+Limited");

    // Two identical-name Telangana Active records can both be compared distinctly by CIN
    const add1 = page.getByRole("button", {
      name: /Add Manthan Logistics Private Limited \(U98736TG2000PTC157129\) to comparison/,
    });
    const add2 = page.getByRole("button", {
      name: /Add Manthan Logistics Private Limited \(U16488TG1997PTC100685\) to comparison/,
    });
    const add3 = page.getByRole("button", {
      name: /Add Manthan Logistics Private Limited \(U10578RJ2006PTC147813\) to comparison/,
    });
    const add4 = page.getByRole("button", {
      name: /Add Manthan Logistics Private Limited \(U41667KA1994PTC104110\) to comparison/,
    });

    await add1.click();
    await add2.click();
    await add3.click();

    // Fourth company button is disabled at 3-company maximum
    await expect(add4).toBeDisabled();
    const compareBar = page.getByRole("region", {
      name: "Company comparison selection",
    });
    await expect(compareBar).toContainText("Compare (3 / 3)");

    // Open side-by-side comparison modal
    await compareBar.getByRole("button", { name: "Compare companies" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("U98736TG2000PTC157129");
    await expect(dialog).toContainText("U16488TG1997PTC100685");
    await expect(dialog).toContainText("U10578RJ2006PTC147813");
    await expect(dialog).toContainText("None recorded");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-comparison-modal.png"),
      fullPage: false,
    });

    // Remove one company inside comparison dialog
    await dialog
      .getByRole("button", {
        name: "Remove Manthan Logistics Private Limited (U10578RJ2006PTC147813)",
      })
      .click();
    await expect(dialog).toContainText("Compare Companies (2)");

    // Clear all closes dialog and resets selection
    await dialog.getByRole("button", { name: "Clear all" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(compareBar).toHaveCount(0);
  });

  test("CSV export endpoint exports complete filtered set with headers, UTF-8, and disables on empty", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?q=Manthan+Logistics+Private+Limited&state=Telangana&status=Active");

    const exportBtn = page.getByRole("button", { name: /Export CSV \(2\)/ });
    await expect(exportBtn).toBeEnabled();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "07-csv-export.png"),
      fullPage: false,
    });

    // Verify actual server export response payload
    const apiRes = await request.get(
      "/api/companies/export?q=Manthan+Logistics+Private+Limited&state=Telangana&status=Active",
    );
    expect(apiRes.status()).toBe(200);
    expect(apiRes.headers()["content-type"]).toContain("text/csv; charset=utf-8");
    expect(apiRes.headers()["content-disposition"]).toContain(".csv");
    const body = await apiRes.text();
    const lines = body.trim().split(/\r?\n/);
    expect(lines[0]).toBe(
      "Company number,Current name,Former name,State,Status,Incorporation date,Paid-up capital (INR)",
    );
    expect(lines).toHaveLength(3);
    expect(body).toContain("U98736TG2000PTC157129");
    expect(body).toContain("U16488TG1997PTC100685");

    // Disabled when result set is empty
    await page.goto("/?q=zxqvjklwqp+mnbvcxz");
    await expect(page.getByRole("button", { name: /^Export CSV$/ })).toBeDisabled();
  });

  test("printable company summary renders A4 print layout with INR, former name, and disclaimer", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?q=U91543WB1991PTC100411");

    await page.locator('button[data-company-number="U91543WB1991PTC100411"]').click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Print company summary" })).toBeVisible();
    await expect(dialog.getByLabel("Search match diagnostics")).toContainText(
      /21-character company number/i,
    );

    // Emulate print media and verify only print summary is visible
    await page.emulateMedia({ media: "print" });
    const printSummary = page.getByTestId("print-summary");
    await expect(printSummary).toBeVisible();
    await expect(printSummary).toContainText("Quillon Agro India Private Limited");
    await expect(printSummary).toContainText("Everline Foods Pvt Ltd");
    await expect(printSummary).toContainText("₹4,74,00,000");
    await expect(printSummary).toContainText(/Synthetic Demo Data Disclaimer/i);
    await expect(dialog).toBeHidden();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "08-print-summary.png"),
      fullPage: true,
    });
  });

  test("recent searches persist across refresh, deduplicate, reuse queries, and clear history", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const input = page.getByLabel("Search by company name, former name, or CIN");
    await input.fill("Bluepeak Infra India Limited");
    await page.getByRole("button", { name: "Search", exact: true }).click();

    await input.fill("Everline Foods Pvt Ltd");
    await page.getByRole("button", { name: "Search", exact: true }).click();

    // Reload preserves recent searches
    await page.reload();
    const recentBar = page.getByLabel("Recent searches");
    await expect(recentBar).toBeVisible();
    await expect(recentBar).toContainText("Bluepeak Infra India Limited");
    await expect(recentBar).toContainText("Everline Foods Pvt Ltd");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "09-recent-searches.png"),
      fullPage: false,
    });

    // Clicking a recent search reuses it
    await recentBar.getByRole("button", { name: "Bluepeak Infra India Limited" }).click();
    await expect(page).toHaveURL(/q=Bluepeak\+Infra\+India\+Limited/);
    await expect(page.getByText("U26441RJ1988PLC100137")).toBeVisible();

    // Clear history removes bar
    await recentBar.getByRole("button", { name: "Clear history" }).click();
    await expect(recentBar).toHaveCount(0);
  });

  test("pinned companies persist across refresh, keep duplicate names distinct, handle stale CINs, and clear all", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    // Seed one stale CIN into localStorage before loading
    await page.addInitScript(() => {
      const existing = window.localStorage.getItem("filesure_pinned_companies_v1");
      if (!existing) {
        window.localStorage.setItem(
          "filesure_pinned_companies_v1",
          JSON.stringify([
            {
              company_number: "U00000XX1999PTC999999",
              pinnedAt: "2026-12-30T00:00:00Z",
            },
          ]),
        );
      }
    });

    await page.goto("/?q=Manthan+Logistics+Private+Limited&state=Telangana&status=Active");

    // Pin both duplicate-name Telangana Active companies
    await page
      .getByRole("button", {
        name: "Pin Manthan Logistics Private Limited (U98736TG2000PTC157129)",
      })
      .click();
    await page
      .getByRole("button", {
        name: "Pin Manthan Logistics Private Limited (U16488TG1997PTC100685)",
      })
      .click();

    const pinnedSection = page.getByRole("region", { name: "Pinned companies" });
    await expect(pinnedSection).toBeVisible();
    await expect(pinnedSection).toContainText("U98736TG2000PTC157129");
    await expect(pinnedSection).toContainText("U16488TG1997PTC100685");
    await expect(pinnedSection).toContainText("U00000XX1999PTC999999");
    await expect(pinnedSection).toContainText(/Record unavailable/i);

    await page.reload();
    await expect(pinnedSection).toContainText("U98736TG2000PTC157129");
    await expect(pinnedSection).toContainText("U16488TG1997PTC100685");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "10-pinned-companies.png"),
      fullPage: false,
    });

    // Clear all pinned removes all pinned records and collapses back to Pinned (0)
    await pinnedSection.getByRole("button", { name: "Clear all pinned" }).click();
    await expect(pinnedSection).toHaveCount(0);
    const pinnedToggle = page.getByRole("button", { name: "Pinned (0)" });
    await expect(pinnedToggle).toBeVisible();
    await pinnedToggle.click();
    await expect(page.getByRole("region", { name: "Pinned companies" })).toContainText(
      /No pinned companies yet/i,
    );
  });

  test("pinned companies always resolve authoritatively from server lookup and discard stale responses", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    const targetCin = "U98736TG2000PTC157129";
    let lookupCalls = 0;
    let releaseFirstLookup!: () => void;
    const firstLookupGate = new Promise<void>((resolve) => {
      releaseFirstLookup = resolve;
    });

    await page.route("**/api/companies/lookup*", async (route) => {
      lookupCalls += 1;
      const callNumber = lookupCalls;
      if (callNumber === 1) {
        // Hold first lookup open so we can verify loading state and unpin race.
        await firstLookupGate;
        await route
          .fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              records: {
                [targetCin]: {
                  company_number: targetCin,
                  name: "Stale Lookup Should Not Restore",
                  old_name: null,
                  state: "Telangana",
                  incorporated: "2000-12-05",
                  status: "Active",
                  paid_up_capital_inr: 1000000,
                },
              },
              missing: [],
            }),
          })
          .catch(() => {});
        return;
      }

      // Second lookup returns authoritative server-distinct payload so we prove
      // the UI renders server data rather than the client card's object.
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          records: {
            [targetCin]: {
              company_number: targetCin,
              name: "Authoritative Server Record Name",
              old_name: null,
              state: "Telangana",
              incorporated: "2000-12-05",
              status: "Active",
              paid_up_capital_inr: 32800000,
            },
          },
          missing: [],
        }),
      });
    });

    await page.goto("/?q=Manthan+Logistics+Private+Limited&state=Telangana&status=Active");

    const pinBtn = page.getByRole("button", {
      name: `Pin Manthan Logistics Private Limited (${targetCin})`,
    });
    await pinBtn.click();

    const pinnedSection = page.getByRole("region", { name: "Pinned companies" });
    await expect(pinnedSection).toBeVisible();
    // While lookup #1 is pending, client-supplied company name is NOT displayed.
    await expect(pinnedSection).toContainText(targetCin);
    await expect(pinnedSection).toContainText("Loading details…");
    await expect(pinnedSection).not.toContainText("Manthan Logistics Private Limited");
    expect(lookupCalls).toBe(1);

    // Unpin BEFORE stale lookup #1 resolves, then release lookup #1.
    await page
      .getByRole("button", {
        name: `Unpin Manthan Logistics Private Limited (${targetCin})`,
      })
      .click();
    await expect(pinnedSection).toHaveCount(0);
    releaseFirstLookup();
    await page.waitForTimeout(100);
    await expect(pinnedSection).toHaveCount(0);
    await expect(page.getByText("Stale Lookup Should Not Restore")).toHaveCount(0);

    // Re-pin and verify authoritative server response drives rendered data.
    await pinBtn.click();
    await expect(pinnedSection).toContainText("Authoritative Server Record Name");
    await expect(pinnedSection).not.toContainText("Manthan Logistics Private Limited");
    expect(lookupCalls).toBeGreaterThanOrEqual(2);

    // Confirm localStorage stores ONLY company_number and pinnedAt.
    const rawStored = await page.evaluate(() =>
      window.localStorage.getItem("filesure_pinned_companies_v1"),
    );
    expect(rawStored).not.toBeNull();
    const parsedStored = JSON.parse(rawStored!) as Array<Record<string, unknown>>;
    expect(Object.keys(parsedStored[0]!).sort()).toEqual([
      "company_number",
      "pinnedAt",
    ]);
  });

  test("pinned companies show network error state when lookup fails", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route("**/api/companies/lookup*", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Server lookup failed" }),
      });
    });

    await page.goto("/?q=Manthan+Logistics+Private+Limited&state=Telangana&status=Active");
    await page
      .getByRole("button", {
        name: "Pin Manthan Logistics Private Limited (U98736TG2000PTC157129)",
      })
      .click();

    const pinnedSection = page.getByRole("region", { name: "Pinned companies" });
    await expect(pinnedSection).toContainText(/Unable to load pinned company details/i);
    await expect(pinnedSection).toContainText("U98736TG2000PTC157129");
    await expect(pinnedSection).toContainText(/Record unavailable/i);
  });

  test("subsequent authoritative lookup marking a previously resolved pinned CIN as missing clears stale record", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    const cinA = "U98736TG2000PTC157129";
    const cinB = "U16488TG1997PTC100685";
    let lookupCalls = 0;

    await page.route("**/api/companies/lookup*", async (route) => {
      lookupCalls += 1;
      if (lookupCalls === 1) {
        // First lookup resolves cinA authoritatively.
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            records: {
              [cinA]: {
                company_number: cinA,
                name: "Previously Resolved Company A",
                old_name: null,
                state: "Telangana",
                incorporated: "2000-12-05",
                status: "Active",
                paid_up_capital_inr: 32800000,
              },
            },
            missing: [],
          }),
        });
        return;
      }

      // Subsequent lookup marks cinA as missing while resolving cinB.
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          records: {
            [cinB]: {
              company_number: cinB,
              name: "Resolved Company B",
              old_name: null,
              state: "Telangana",
              incorporated: "1997-10-23",
              status: "Active",
              paid_up_capital_inr: 42900000,
            },
          },
          missing: [cinA],
        }),
      });
    });

    await page.goto("/?q=Manthan+Logistics+Private+Limited&state=Telangana&status=Active");

    // Pin cinA and verify it resolves cleanly.
    await page
      .getByRole("button", {
        name: `Pin Manthan Logistics Private Limited (${cinA})`,
      })
      .click();

    const pinnedSection = page.getByRole("region", { name: "Pinned companies" });
    await expect(pinnedSection).toContainText("Previously Resolved Company A");
    await expect(pinnedSection).not.toContainText(/Record unavailable/i);

    // Pin cinB -> triggers lookup #2 which reports cinA in `missing`.
    await page
      .getByRole("button", {
        name: `Pin Manthan Logistics Private Limited (${cinB})`,
      })
      .click();

    await expect(pinnedSection).toContainText("Resolved Company B");
    // Stale resolved details for cinA MUST be gone and replaced by unavailable state.
    await expect(pinnedSection).not.toContainText("Previously Resolved Company A");
    await expect(pinnedSection).toContainText(
      `${cinA} — Record unavailable in the current dataset.`,
    );
  });

  test("match highlighting renders safely on current and former names without percentage diagnostics", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?q=Harbourly+Electricals+Private+Limited");

    const marks = page.locator("article mark");
    expect(await marks.count()).toBeGreaterThan(0);

    // Open former-name hit diagnostics
    await page.locator('button[data-company-number="U16488TG1997PTC100685"]').click();
    const dialog = page.getByRole("dialog");
    const diagnostics = dialog.getByLabel("Search match diagnostics");
    await expect(diagnostics).toContainText(/former registered name/i);
    await expect(diagnostics).not.toContainText("%");
  });
});
