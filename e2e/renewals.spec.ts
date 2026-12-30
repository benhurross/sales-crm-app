import { test, expect } from "./fixtures.js";

test.describe("renewals", () => {
  test("another salesman does not see someone else's renewal", async ({ salesman2Page: page }) => {
    await page.goto("/renewals");
    await expect(page.getByRole("heading", { name: "Renewals" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("cell", { name: /Renewal Due/ })).toHaveCount(0);
  });

  test("a salesman starts a renewal due within 60 days, which becomes next year's lead", async ({ salesmanPage: page }, testInfo) => {
    const client = `Renewal Due ${testInfo.project.name}`;
    await page.goto("/renewals");
    const row = page.getByRole("row").filter({ hasText: client });
    await expect(row).toBeVisible({ timeout: 15_000 });
    await expect(row).toContainText("in 20 days");

    await row.getByRole("button", { name: "Start" }).click();
    await expect(page.getByText(`Lead created for ${client}`)).toBeVisible({ timeout: 10_000 });
    await expect(row).toHaveCount(0);

    // the renewal's policy date is when it is due, 20 days from now
    const policyYear = new Date(Date.now() + 20 * 86_400_000).getFullYear();
    await page.goto(`/leads?year=${policyYear}`);
    const lead = page.getByRole("row").filter({ hasText: client }).filter({ hasText: "Pending" });
    await expect(lead).toBeVisible({ timeout: 15_000 });
    await expect(lead).toContainText("Renewal");

    await page.getByLabel("Year").selectOption(String(policyYear - 1));
    await expect(page.getByRole("row").filter({ hasText: client })).toHaveCount(1);
    await expect(page.getByRole("row").filter({ hasText: client })).toContainText("Secured");
  });

  test("the dashboard and targets switch year", async ({ adminPage: page }) => {
    await page.goto("/targets");
    await expect(page.getByRole("cell", { name: /test salesman 1/i })).toBeVisible({ timeout: 15_000 });
    const year = new Date().getFullYear();
    await page.getByLabel("Year").selectOption(String(year + 1));
    // no targets are set for next year yet
    await expect(page.getByRole("row").filter({ hasText: "Test Salesman 1" })).toContainText("--");
  });
});
