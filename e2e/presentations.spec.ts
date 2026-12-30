import { test, expect } from "./fixtures.js";

const year = new Date().getFullYear();

test.describe("presentations", () => {
  test("a lead below the thresholds gets the Company Profile only", async ({ salesmanPage: page }) => {
    await page.goto(`/leads?year=${year}`);
    await page.getByRole("row").filter({ hasText: "Beta Industries" }).getByRole("button", { name: "Create presentation" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("A tailored presentation is for leads with an estimated premium of at least")).toBeVisible();
    await expect(dialog.getByLabel("Content for the deck")).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Generate" })).toHaveCount(0);
    await expect(dialog.getByRole("checkbox", { name: /admin exception/ })).toHaveCount(0);
    const profile = dialog.getByRole("link", { name: "Company Profile (English)" });
    await expect(profile).toBeVisible();

    const res = await page.request.get((await profile.getAttribute("href"))!);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("presentationml");
  });

  test("an admin sees the exception on a lead below the thresholds", async ({ adminPage: page }) => {
    await page.goto(`/leads?year=${year}`);
    await page.getByRole("row").filter({ hasText: "Epsilon Ltd" }).getByRole("button", { name: "Create presentation" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("A tailored presentation is for leads")).toBeVisible();
    await expect(dialog.getByRole("checkbox", { name: /admin exception/ })).not.toBeChecked();
  });

  test("an eligible lead: without content or website the Company Profile; with a website, generation waits for server setup", async ({ salesmanPage: page }) => {
    await page.goto(`/leads?year=${year}`);
    await page.getByRole("row").filter({ hasText: "Gamma LLC" }).getByRole("button", { name: "Create presentation" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("No content or website?")).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Company Profile (English)" })).toBeVisible();

    await dialog.getByLabel("Client website").fill("https://example.com");
    await expect(dialog.getByText("not set up on the server")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Generate" })).toBeDisabled();
  });

  test("with the salesman's own content, no website is needed", async ({ salesmanPage: page }) => {
    await page.goto(`/leads?year=${year}`);
    await page.getByRole("row").filter({ hasText: "Gamma LLC" }).getByRole("button", { name: "Create presentation" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Content for the deck").fill("Gamma runs two factories in Dammam.");
    await expect(dialog.getByText("uses the AP Plus colors")).toBeVisible();
    await expect(dialog.getByRole("link", { name: /Company Profile/ })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Generate" })).toBeVisible();
    await expect(dialog.getByLabel("Industry")).toHaveCount(0);

    await dialog.getByLabel("Content for the deck").fill("");
    await dialog.locator('input[type="file"]').setInputFiles({ name: "brief.txt", mimeType: "text/plain", buffer: Buffer.from("Two factories in Dammam.") });
    await expect(dialog.getByText("brief.txt")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Generate" })).toBeVisible();
    await dialog.getByRole("button", { name: "Remove file" }).click();
    await expect(dialog.getByRole("link", { name: "Company Profile (English)" })).toBeVisible();
  });

  test("an admin sets the thresholds in Settings", async ({ adminPage: page }) => {
    await page.goto("/settings/presentations");
    await expect(page.getByLabel(/Minimum estimated premium/)).toHaveValue("5000000");
    await expect(page.getByLabel(/Minimum commission/)).toHaveValue("100000");
  });

  test("a salesman downloads a deck only after an approver approves it", async ({ salesmanPage, managerPage }, testInfo) => {
    const language = testInfo.project.name === "chromium" ? "English" : "Arabic";
    const deckRow = (p: typeof salesmanPage) => p.getByRole("row").filter({ hasText: "Acme Corp" }).filter({ hasText: language });

    await salesmanPage.goto("/presentations");
    await expect(deckRow(salesmanPage)).toContainText("Awaiting approval");
    await expect(deckRow(salesmanPage).getByRole("link", { name: "Download" })).toHaveCount(0);

    await managerPage.goto("/presentations");
    await expect(managerPage.getByRole("link", { name: "Presentations" }).locator("..").getByLabel(/awaits? review/)).toBeVisible();
    await expect(deckRow(managerPage).getByRole("link", { name: "Download" })).toBeVisible();
    await deckRow(managerPage).getByRole("button", { name: "Approve" }).click();
    await expect(deckRow(managerPage)).toContainText("Approved");
    await expect(deckRow(managerPage)).toContainText("Test Manager");

    await salesmanPage.reload();
    const download = deckRow(salesmanPage).getByRole("link", { name: "Download" });
    await expect(download).toBeVisible();
    expect((await salesmanPage.request.get((await download.getAttribute("href"))!)).status()).toBe(200);
  });

  test("other salesmen do not see the deck", async ({ salesman2Page: page }) => {
    await page.goto("/presentations");
    await expect(page.getByRole("heading", { name: "Presentations" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "Acme Corp" })).toHaveCount(0);
  });
});
