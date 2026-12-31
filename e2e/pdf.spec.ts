import { PDFDocument, PDFDict, PDFName, StandardFonts } from "pdf-lib";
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
    for (const name of ["Merge", "Split", "Organize", "Compress", "Fill in", "Sign", "Black out", "PDF to Word", "Images to PDF", "Numbers & watermark"])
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

  test("blacks out found text and drawn boxes, replacing only those pages", async ({ salesmanPage: page }) => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    doc.addPage([595, 842]).drawText("Cover page", { x: 50, y: 700, size: 14, font });
    doc.addPage([595, 842]).drawText("IBAN SA0380000000608010167519", { x: 50, y: 700, size: 14, font });
    doc.addPage([595, 842]).drawText("Terms", { x: 50, y: 700, size: 14, font });

    await page.goto("/workspace/pdf/redact");
    await page.locator('input[type="file"]').setInputFiles({ name: "bank.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) });
    await page.getByLabel("Text to black out").fill("sa0380000000608010167519");
    await page.getByRole("button", { name: "Find and black out" }).click();
    await expect(page.getByText("1 place blacked out")).toBeVisible();
    await expect(page.getByText("Page 2 of 3")).toBeVisible();

    await page.getByRole("button", { name: "Previous page" }).click();
    const box = (await page.getByTestId("pdf-page").boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 60);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y + 100, { steps: 5 });
    await page.mouse.up();
    await expect(page.getByText("2 boxes on 2 pages")).toBeVisible();

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Black out and download" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("bank-redacted.pdf");
    const out = await PDFDocument.load(await (await file.createReadStream()).toArray().then((c) => Buffer.concat(c)));
    const images = out.getPages().map((p) => (p.node.Resources()?.lookupMaybe(PDFName.of("XObject"), PDFDict)?.keys().length ?? 0) > 0);
    expect(images).toEqual([true, true, false]);
  });

  test("an unknown tool is not found", async ({ salesmanPage: page }) => {
    await page.goto("/workspace/pdf/nothing");
    await expect(page.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
  });
});
