import { PDFDocument } from "pdf-lib";
import { test, expect } from "./fixtures.js";

async function samplePdf(pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([595, 842]);
  return Buffer.from(await doc.save());
}

test.describe("PDF toolkit", () => {
  test("is in the Workspace menu with every tool, for salesmen too", async ({ salesmanPage: page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "PDF toolkit" }).click();
    await expect(page.getByRole("heading", { name: "PDF toolkit" })).toBeVisible();
    for (const name of ["Merge", "Split", "Organize", "Compress", "Fill in", "Sign", "PDF to Word", "Images to PDF", "Numbers & watermark"])
      await expect(page.getByRole("link", { name: new RegExp(`^${name}`) })).toBeVisible();
    await expect(page.getByText("Your files never leave this computer")).toBeVisible();
  });

  test("merges two PDFs in the browser without uploading them", async ({ salesmanPage: page }) => {
    const uploads: string[] = [];
    page.on("request", (r) => r.method() !== "GET" && uploads.push(r.url()));
    await page.goto("/workspace/pdf/merge");
    const input = page.locator('input[type="file"]');
    await input.setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: await samplePdf(2) });
    await input.setInputFiles({ name: "b.pdf", mimeType: "application/pdf", buffer: await samplePdf(3) });
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Merge PDFs" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("merged.pdf");
    const merged = await PDFDocument.load(await (await file.createReadStream()).toArray().then((c) => Buffer.concat(c)));
    expect(merged.getPageCount()).toBe(5);
    expect(uploads.filter((u) => u.includes("/api/"))).toEqual([]);
  });

  test("an unknown tool is not found", async ({ salesmanPage: page }) => {
    await page.goto("/workspace/pdf/nothing");
    await expect(page.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
  });
});
