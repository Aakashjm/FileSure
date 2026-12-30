import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = path.join(process.cwd(), "screenshots");
mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe("FileSure Phase 3 Core UI", () => {
  test("initial screen browses all 600 companies without paid-up capital on compact cards", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Discover and Explore Companies" }),
    ).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByAltText("FileSure").first()).toBeVisible();
    await expect(page.getByText(/Synthetic demo dataset/i).first()).toBeVisible();
    await expect(page.getByText(/Showing\s+600\s+of\s+600\s+companies/i)).toBeVisible();

    const cards = page.locator("article button[data-company-number]");
    await expect(cards).toHaveCount(600);

    // Compact cards must display incorporation date and must NOT display paid-up capital (₹)
    const firstCardText = await cards.first().innerText();
    expect(firstCardText).toMatch(/(?:Incorporated:|Inc\.)\s+\d+\s+[A-Z][a-z]{2}\s+\d{4}/);
    expect(firstCardText).not.toContain("₹");

    // Verify responsive 3-column grid on desktop (1280px)
    const gridCols = await page
      .locator('section[aria-label="Company search results"] > div')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    expect(gridCols).toBe(3);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-initial-desktop.png"),
      fullPage: false,
    });
  });

  test("supports unified search, duplicate disambiguation, former names, and fuzzy typos", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const input = page.getByLabel("Search by company name, former name, or CIN");
    await input.fill("Harbourly Electricals Private Limited");
    await page.getByRole("button", { name: "Search", exact: true }).click();

    await expect(page).toHaveURL(/q=Harbourly\+Electricals\+Private\+Limited/);
    await expect(page.getByText("U78609RJ2019PTC145210")).toBeVisible();
    await expect(page.getByText("U80635KL2019PTC169733")).toBeVisible();
    await expect(page.getByText("U16488TG1997PTC100685")).toBeVisible();
    await expect(page.getByText(/Previously named/i).first()).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-search-results.png"),
      fullPage: false,
    });

    // Exact CIN lookup (lowercase Telangana TG)
    await input.fill("u16488tg1997ptc100685");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByText(/Showing\s+1\s+of\s+600\s+companies/i)).toBeVisible();
    await expect(page.getByText("Exact CIN")).toBeVisible();

    // Fuzzy typo query
    await input.fill("Everlin Fods Pvt Ltd");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByText("U91543WB1991PTC100411")).toBeVisible();
    await expect(page.getByText("Everline Foods Pvt Ltd")).toBeVisible();
  });

  test("supports state/status filters, clearing filters, and URL + back/forward sync", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const input = page.getByLabel("Search by company name, former name, or CIN");
    await input.fill("Manthan Logistics Private Limited");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/q=Manthan\+Logistics\+Private\+Limited/);

    await page.getByLabel("State", { exact: true }).selectOption("Telangana");
    await expect(page).toHaveURL(/state=Telangana/);
    await page.getByLabel("Company status", { exact: true }).selectOption("Active");
    await expect(page).toHaveURL(/status=Active/);

    // Duplicate same-name + same-state + same-status entities both remain visible
    await expect(page.getByText(/Showing\s+2\s+of\s+600\s+companies/i)).toBeVisible();
    await expect(page.getByText("U98736TG2000PTC157129")).toBeVisible();
    await expect(page.getByText("U16488TG1997PTC100685")).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-filtered-results.png"),
      fullPage: false,
    });

    // Reload preserves full search & filter state
    await page.reload();
    await expect(input).toHaveValue("Manthan Logistics Private Limited");
    await expect(page.getByLabel("State", { exact: true })).toHaveValue("Telangana");
    await expect(page.getByLabel("Company status", { exact: true })).toHaveValue("Active");
    await expect(page.getByText(/Showing\s+2\s+of\s+600\s+companies/i)).toBeVisible();

    // Clear filters preserves search query and removes filter URL params
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).not.toHaveURL(/state=/);
    await expect(page).not.toHaveURL(/status=/);
    await expect(input).toHaveValue("Manthan Logistics Private Limited");

    // Browser Back restores the filtered state
    await page.goBack();
    await expect(page).toHaveURL(/state=Telangana/);
    await expect(page).toHaveURL(/status=Active/);
    await expect(page.getByText(/Showing\s+2\s+of\s+600\s+companies/i)).toBeVisible();

    // Browser Forward restores cleared-filter state
    await page.goForward();
    await expect(page).not.toHaveURL(/state=/);
  });

  test("details panel opens with keyboard, traps focus, formats INR with tooltip, closes on Escape, and restores focus", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?q=U91543WB1991PTC100411");

    const trigger = page.locator('button[data-company-number="U91543WB1991PTC100411"]');
    await expect(trigger).toBeVisible();

    // Open via keyboard Enter
    await trigger.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Quillon Agro India Private Limited" }),
    ).toBeVisible();
    await expect(dialog.getByText("Everline Foods Pvt Ltd")).toBeVisible();
    await expect(dialog.getByText("₹4,74,00,000")).toBeVisible();

    // Focus moved inside the panel
    const closeBtn = dialog.getByRole("button", { name: "Close company details" });
    await expect(closeBtn).toBeFocused();

    // Tab moves to tooltip button and opens plain-language tooltip
    await page.keyboard.press("Tab");
    const tooltipBtn = dialog.getByRole("button", { name: "About paid-up capital" });
    await expect(tooltipBtn).toBeFocused();
    const tooltip = dialog.getByRole("tooltip");
    await expect(tooltip).toContainText(/shareholders have actually paid/i);

    // Accessible aria-describedby links button directly to the open tooltip
    const tooltipId = await tooltip.getAttribute("id");
    expect(tooltipId).toBeTruthy();
    await expect(tooltipBtn).toHaveAttribute("aria-describedby", tooltipId!);

    // Geometric non-overlap and bounds check on desktop viewport
    const labelEl = dialog.getByText("Paid-up capital", { exact: true });
    const amountEl = dialog.getByTestId("paid-up-capital-amount");
    const [dialogBox, labelBox, amountBox, tooltipBox] = await Promise.all([
      dialog.boundingBox(),
      labelEl.boundingBox(),
      amountEl.boundingBox(),
      tooltip.boundingBox(),
    ]);
    expect(dialogBox).not.toBeNull();
    expect(labelBox).not.toBeNull();
    expect(amountBox).not.toBeNull();
    expect(tooltipBox).not.toBeNull();

    const boxesOverlap = (
      a: NonNullable<typeof tooltipBox>,
      b: NonNullable<typeof tooltipBox>,
    ) =>
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y;

    expect(boxesOverlap(tooltipBox!, labelBox!)).toBe(false);
    expect(boxesOverlap(tooltipBox!, amountBox!)).toBe(false);
    expect(tooltipBox!.y).toBeGreaterThanOrEqual(amountBox!.y + amountBox!.height);
    expect(tooltipBox!.x).toBeGreaterThanOrEqual(dialogBox!.x);
    expect(tooltipBox!.x + tooltipBox!.width).toBeLessThanOrEqual(
      dialogBox!.x + dialogBox!.width,
    );
    expect(tooltipBox!.y + tooltipBox!.height).toBeLessThanOrEqual(
      dialogBox!.y + dialogBox!.height,
    );
    expect(tooltipBox!.x + tooltipBox!.width).toBeLessThanOrEqual(1280);
    expect(tooltipBox!.y + tooltipBox!.height).toBeLessThanOrEqual(800);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-details-panel.png"),
      fullPage: false,
    });

    // Verify tooltip stays non-overlapping and fully contained within dialog & viewport on mobile (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    const [mobileDialogBox, mobileLabelBox, mobileAmountBox, mobileTooltipBox] =
      await Promise.all([
        dialog.boundingBox(),
        labelEl.boundingBox(),
        amountEl.boundingBox(),
        tooltip.boundingBox(),
      ]);
    expect(mobileDialogBox).not.toBeNull();
    expect(mobileLabelBox).not.toBeNull();
    expect(mobileAmountBox).not.toBeNull();
    expect(mobileTooltipBox).not.toBeNull();

    expect(boxesOverlap(mobileTooltipBox!, mobileLabelBox!)).toBe(false);
    expect(boxesOverlap(mobileTooltipBox!, mobileAmountBox!)).toBe(false);
    expect(mobileTooltipBox!.y).toBeGreaterThanOrEqual(
      mobileAmountBox!.y + mobileAmountBox!.height,
    );
    expect(mobileTooltipBox!.x).toBeGreaterThanOrEqual(mobileDialogBox!.x);
    expect(mobileTooltipBox!.x + mobileTooltipBox!.width).toBeLessThanOrEqual(
      mobileDialogBox!.x + mobileDialogBox!.width,
    );
    expect(mobileTooltipBox!.y).toBeGreaterThanOrEqual(mobileDialogBox!.y);
    expect(mobileTooltipBox!.y + mobileTooltipBox!.height).toBeLessThanOrEqual(
      mobileDialogBox!.y + mobileDialogBox!.height,
    );
    expect(mobileTooltipBox!.x).toBeGreaterThanOrEqual(0);
    expect(mobileTooltipBox!.x + mobileTooltipBox!.width).toBeLessThanOrEqual(390);
    expect(mobileTooltipBox!.y).toBeGreaterThanOrEqual(0);
    expect(mobileTooltipBox!.y + mobileTooltipBox!.height).toBeLessThanOrEqual(844);
    await page.setViewportSize({ width: 1280, height: 800 });

    // Focus wraps through Print button and back to close button (trapped inside dialog)
    const printBtn = dialog.getByRole("button", { name: "Print company summary" });
    await page.keyboard.press("Tab");
    await expect(printBtn).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(closeBtn).toBeFocused();

    // Shift+Tab wraps backwards inside dialog
    await page.keyboard.press("Shift+Tab");
    await expect(printBtn).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(tooltipBtn).toBeFocused();

    // Escape closes tooltip first (without closing dialog)
    await page.keyboard.press("Escape");
    await expect(dialog.getByRole("tooltip")).toHaveCount(0);
    await expect(dialog).toBeVisible();

    // Hover and click behavior still work after closing with Escape
    await tooltipBtn.click();
    await expect(dialog.getByRole("tooltip")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog.getByRole("tooltip")).toHaveCount(0);
    await expect(dialog).toBeVisible();

    // Second Escape closes the dialog and restores focus to triggering card
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // URL preserved (details panel does not pollute URL)
    await expect(page).toHaveURL(/q=U91543WB1991PTC100411/);
  });

  test("tooltip opens on cold mouse click from an unfocused button and respects nested Escape", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?q=U91543WB1991PTC100411");

    const trigger = page.locator('button[data-company-number="U91543WB1991PTC100411"]');
    await trigger.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const closeBtn = dialog.getByRole("button", { name: "Close company details" });
    const tooltipBtn = dialog.getByRole("button", { name: "About paid-up capital" });
    const tooltip = dialog.getByRole("tooltip");

    // Confirm tooltip starts unfocused and hidden
    await expect(closeBtn).toBeFocused();
    await expect(tooltipBtn).not.toBeFocused();
    await expect(tooltip).toHaveCount(0);

    // Cold mouse click on unfocused button must leave tooltip OPEN
    await tooltipBtn.click();
    await expect(tooltip).toBeVisible();
    const tooltipId = await tooltip.getAttribute("id");
    expect(tooltipId).toBeTruthy();
    await expect(tooltipBtn).toHaveAttribute("aria-describedby", tooltipId!);

    // Second click toggles tooltip closed
    await tooltipBtn.click();
    await expect(tooltip).toHaveCount(0);

    // Third click reopens tooltip
    await tooltipBtn.click();
    await expect(tooltip).toBeVisible();

    // First Escape closes tooltip only; dialog remains visible
    await page.keyboard.press("Escape");
    await expect(tooltip).toHaveCount(0);
    await expect(dialog).toBeVisible();

    // Second Escape closes dialog and restores focus
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("tooltip toggles reliably on click without former name (Orchidale Software Private Limited) and respects nested Escape", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const orchidaleBtn = page
      .locator("article button[data-company-number]")
      .filter({ hasText: "Orchidale Software Private Limited" })
      .first();
    await expect(orchidaleBtn).toBeVisible();
    await orchidaleBtn.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Orchidale Software Private Limited" }),
    ).toBeVisible();
    await expect(dialog.getByText("Former name")).toHaveCount(0);

    const tooltipBtn = dialog.getByRole("button", { name: "About paid-up capital" });
    const tooltip = dialog.getByRole("tooltip");

    // 1. First click opens tooltip
    await tooltipBtn.click();
    await expect(tooltip).toBeVisible();
    await expect(tooltipBtn).toHaveAttribute("aria-expanded", "true");

    // 2. Second click closes tooltip
    await tooltipBtn.click();
    await expect(tooltip).toHaveCount(0);
    await expect(tooltipBtn).toHaveAttribute("aria-expanded", "false");

    // 3. Third click opens tooltip
    await tooltipBtn.click();
    await expect(tooltip).toBeVisible();
    await expect(tooltipBtn).toHaveAttribute("aria-expanded", "true");

    // 4. First Escape closes tooltip only
    await page.keyboard.press("Escape");
    await expect(tooltip).toHaveCount(0);
    await expect(dialog).toBeVisible();

    // 5. Next Escape closes modal and restores focus
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(orchidaleBtn).toBeFocused();
  });

  test("handles invalid URL params, malformed CIN, empty results, and no-results-after-filters", async ({
    page,
  }) => {
    // Unknown state URL param
    await page.goto("/?state=Atlantis");
    await expect(page.locator('main [role="alert"]')).toContainText(
      /Invalid filter parameter/i,
    );
    await page
      .locator('main [role="alert"]')
      .getByRole("button", { name: "Clear filters" })
      .click();
    await expect(page.getByText(/Showing\s+600\s+of\s+600\s+companies/i)).toBeVisible();

    // Invalid sort URL param safely falls back with notice
    await page.goto("/?q=Bluepeak+Infra+India+Limited&sort=bogus");
    await expect(page.getByText(/Unsupported sort option/i)).toBeVisible();
    await expect(page.getByText("U26441RJ1988PLC100137")).toBeVisible();

    // Malformed legacy Telangana TS CIN
    await page.goto("/?q=U16488TS1997PTC100685");
    await expect(page.locator('main [role="alert"]')).toContainText(
      /Invalid CIN format/i,
    );
    await expect(page.locator('main [role="alert"]')).toContainText(/TG/);

    // No results after filters
    await page.goto("/?q=Bluepeak+Infra+India+Limited&state=Kerala");
    await expect(page.getByRole("status")).toContainText(/No results match these filters/i);

    // Empty gibberish query
    await page.goto("/?q=zxqvjklwqp+mnbvcxz");
    await expect(page.getByRole("status")).toContainText(/No matching companies/i);
  });

  test("renders cleanly without horizontal overflow on mobile and tablet viewports", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?q=Manthan+Logistics+Private+Limited&state=Telangana");
    await expect(page.getByText(/Showing\s+2\s+of\s+600\s+companies/i)).toBeVisible();

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mobileOverflow).toBe(false);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-mobile-view.png"),
      fullPage: false,
    });

    // Mobile filter drawer toggles cleanly and shows active count badge
    await page.setViewportSize({ width: 390, height: 844 });
    const filtersToggle = page.getByRole("button", { name: /^Filters/i });
    await expect(filtersToggle).toBeVisible();
    await expect(filtersToggle).toHaveAttribute("aria-expanded", "false");
    await filtersToggle.click();
    await expect(filtersToggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByLabel("State", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Company status", { exact: true })).toBeVisible();
    await filtersToggle.click();
    await expect(filtersToggle).toHaveAttribute("aria-expanded", "false");

    await page.setViewportSize({ width: 768, height: 1024 });
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(tabletOverflow).toBe(false);
  });

  test("centers company modal, locks background scroll, closes on backdrop click, and tracks selected row across clicks, scroll, sort, and filters", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const articles = page.locator("article[data-company-number]");
    const firstArticle = articles.nth(0);
    const secondArticle = articles.nth(1);
    const firstCin = await firstArticle.getAttribute("data-company-number");
    const secondCin = await secondArticle.getAttribute("data-company-number");
    expect(firstCin).toBeTruthy();
    expect(secondCin).toBeTruthy();
    expect(firstCin).not.toBe(secondCin);

    // Click first company -> centered modal opens & row is highlighted
    await firstArticle.locator("button[data-company-number]").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(firstArticle).toHaveAttribute("data-selected", "true");
    await expect(secondArticle).toHaveAttribute("data-selected", "false");

    // Background scroll locked while modal open
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe(
      "hidden",
    );

    // Centered horizontally & vertically, detached from left/right edges, bounded size
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThan(20);
    expect(box!.x + box!.width).toBeLessThan(1280 - 20);
    expect(box!.width).toBeLessThanOrEqual(680);
    expect(box!.height).toBeLessThanOrEqual(Math.ceil(800 * 0.85) + 1);
    const centerX = box!.x + box!.width / 2;
    const centerY = box!.y + box!.height / 2;
    expect(Math.abs(centerX - 640)).toBeLessThan(4);
    expect(Math.abs(centerY - 400)).toBeLessThan(4);

    // Backdrop click closes modal; selected row stays highlighted; scroll unlocked
    await page.mouse.click(24, 24);
    await expect(dialog).toHaveCount(0);
    await expect(firstArticle).toHaveAttribute("data-selected", "true");
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe(
      "hidden",
    );

    // Selected border moves naturally with the row when scrolling
    const beforeScroll = await firstArticle.boundingBox();
    await page.evaluate(() => window.scrollTo(0, 220));
    const afterScroll = await firstArticle.boundingBox();
    expect(beforeScroll).not.toBeNull();
    expect(afterScroll).not.toBeNull();
    expect(afterScroll!.y).toBeLessThan(beforeScroll!.y - 150);
    await expect(firstArticle).toHaveAttribute("data-selected", "true");

    // Clicking second company transfers selected border strictly to second CIN
    await secondArticle.locator("button[data-company-number]").click();
    await expect(dialog).toBeVisible();
    await expect(firstArticle).toHaveAttribute("data-selected", "false");
    await expect(secondArticle).toHaveAttribute("data-selected", "true");

    // Close via close button -> selection retained on second CIN
    await dialog.getByRole("button", { name: "Close company details" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(secondArticle).toHaveAttribute("data-selected", "true");

    // Sort changes row positions — selection follows CIN, NOT row index
    await page.evaluate(() => window.scrollTo(0, 0));
    await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/companies") &&
          r.url().includes("sort=name_asc") &&
          r.status() === 200,
      ),
      page.getByLabel("Sort order").selectOption("name_asc"),
    ]);
    await expect(page).toHaveURL(/sort=name_asc/);
    const selectedAfterSort = page.locator('article[data-selected="true"]');
    await expect(selectedAfterSort).toHaveCount(1);
    await expect(selectedAfterSort).toHaveAttribute("data-company-number", secondCin!);

    // Filter matching a different state hides the selected row instead of highlighting wrong row
    await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/companies") &&
          r.url().includes("state=Telangana") &&
          r.status() === 200,
      ),
      page.getByLabel("State", { exact: true }).selectOption("Telangana"),
    ]);
    await expect(page).toHaveURL(/state=Telangana/);
    const selectedAfterFilter = page.locator('article[data-selected="true"]');
    const secondStillVisible =
      (await page
        .locator(`article[data-company-number="${secondCin!}"]`)
        .count()) > 0;
    if (secondStillVisible) {
      await expect(selectedAfterFilter).toHaveAttribute(
        "data-company-number",
        secondCin!,
      );
    } else {
      await expect(selectedAfterFilter).toHaveCount(0);
    }

    // Restoring filters restores highlight on the exact same CIN
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/api/companies") && r.status() === 200,
      ),
      page.getByRole("button", { name: /Clear filters/i }).click(),
    ]);
    await expect(
      page.locator(`article[data-company-number="${secondCin!}"]`),
    ).toHaveAttribute("data-selected", "true");

    // Tablet (768x1024) & Mobile (390x844) centered modal containment
    await page.locator(`button[data-company-number="${secondCin!}"]`).click();
    await expect(dialog).toBeVisible();

    await page.setViewportSize({ width: 768, height: 1024 });
    const tabBox = await dialog.boundingBox();
    expect(tabBox).not.toBeNull();
    expect(tabBox!.x).toBeGreaterThanOrEqual(16);
    expect(tabBox!.x + tabBox!.width).toBeLessThanOrEqual(768 - 16);
    expect(Math.abs(tabBox!.x + tabBox!.width / 2 - 384)).toBeLessThan(4);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobBox = await dialog.boundingBox();
    expect(mobBox).not.toBeNull();
    expect(mobBox!.x).toBeGreaterThanOrEqual(12);
    expect(mobBox!.x + mobBox!.width).toBeLessThanOrEqual(390 - 12);
    expect(mobBox!.height).toBeLessThanOrEqual(Math.ceil(844 * 0.85) + 1);
    const mobOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mobOverflow).toBe(false);
  });
});
