import JSZip from "jszip";
import sharp from "sharp";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { clientLogo, photoUrl } from "../src/server/presentations/assets";
import { fileText } from "../src/server/presentations/content";
import { DEFAULT_THRESHOLDS, presentationEligible } from "../src/lib/presentations";
import { outlineSchema } from "../src/server/presentations/outline";
import { renderDeck, renderProfile, type PhotoRef } from "../src/server/presentations/render";
import { isApprover } from "../src/server/presentations/store";
import { luminance, themeFrom } from "../src/server/presentations/theme";
import { sampleOutline } from "./fixtures/outline";

const slideCount = async (file: Buffer) => Object.keys((await JSZip.loadAsync(file)).files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length;

/** Every slide's relationships, where PowerPoint keeps hyperlink targets (with & written as &amp;). */
const slideRels = async (file: Buffer) => {
  const zip = await JSZip.loadAsync(file);
  const rels = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/_rels\/.+\.rels$/.test(f)).map((f) => zip.file(f)!.async("string")));
  return rels.join("\n").replaceAll("&amp;", "&");
};

describe("outline schema", () => {
  it("accepts a complete outline", () => {
    expect(outlineSchema.safeParse(sampleOutline).success).toBe(true);
  });

  it("rejects unknown icons, bad colors and too many slides", () => {
    const card = sampleOutline.slides[1];
    expect(outlineSchema.safeParse({ ...sampleOutline, colors: { primary: "teal", accent: "#C8962E" } }).success).toBe(false);
    expect(outlineSchema.safeParse({ ...sampleOutline, slides: [{ ...card, cards: [{ icon: "rocket-ship", heading: "x", text: "y" }, ...("cards" in card ? card.cards : [])] }] }).success).toBe(false);
    expect(outlineSchema.safeParse({ ...sampleOutline, slides: Array(12).fill(sampleOutline.slides[0]) }).success).toBe(false);
  });
});

describe("theme", () => {
  it("darkens light brand colors until white text reads on them", () => {
    const t = themeFrom("#F5D90A", "#FFE680");
    expect(luminance(t.primary)).toBeLessThanOrEqual(0.18);
    expect(luminance(t.accent)).toBeLessThanOrEqual(0.18);
    expect(luminance(t.tint)).toBeGreaterThan(0.8);
  });

  it("keeps colors that are already dark", () => {
    expect(themeFrom("#0A2A66", "#00577C").primary).toBe("0A2A66");
  });
});

describe("photos and logos", () => {
  it("uses Wikimedia's 1920-pixel thumbnail instead of the original", () => {
    expect(photoUrl("https://upload.wikimedia.org/wikipedia/commons/2/20/Riyadh_Skyline.jpg")).toBe(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Riyadh_Skyline.jpg/1920px-Riyadh_Skyline.jpg",
    );
    expect(photoUrl("https://live.staticflickr.com/1/2.jpg")).toBe("https://live.staticflickr.com/1/2.jpg");
  });

  it("fetches a client logo only from the client's own site over HTTPS", async () => {
    await expect(clientLogo("https://evil.example.net/logo.png", "https://www.client.com")).resolves.toBeUndefined();
    await expect(clientLogo("http://client.com/logo.png", "https://client.com")).resolves.toBeUndefined();
    await expect(clientLogo("https://192.168.0.1/logo.png", "https://client.com")).resolves.toBeUndefined();
  });
});

describe("rendering", () => {
  let photos: Map<string, PhotoRef>;
  beforeAll(async () => {
    const png = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#4a7a8c" } }).png().toBuffer();
    const url = `data:image/png;base64,${png.toString("base64")}`;
    photos = new Map(["p1", "p2", "p3", "p4"].map((id) => [id, { query: "hospital ward", url, page: "https://commons.wikimedia.org/wiki/File:Test.jpg", credit: "Test / wikimedia, BY 4.0" }]));
  });

  it.each(["en", "ar"] as const)("builds a %s client deck: cover, five introduction slides, the client slides and the closing slide", async (language) => {
    const file = await renderDeck({ outline: sampleOutline, language, photos, website: "https://example.com", city: "Jeddah", date: new Date(2026, 11, 1) });
    expect(await slideCount(file)).toBe(1 + 5 + sampleOutline.slides.length + 1);
  }, 30_000);

  it("links each photo it cannot download, and each photo the search could not find, from a placeholder", async () => {
    const broken = new Map([...photos].map(([id, p]) => [id, id === "p1" ? { query: "Jeddah skyline" } : { ...p, url: "data:image/png;base64,bm90IGFuIGltYWdl" }]));
    const file = await renderDeck({ outline: { ...sampleOutline, coverPhoto: "p1" }, language: "en", photos: broken, website: "https://example.com", city: "Jeddah", date: new Date() });
    const rels = await slideRels(file);
    expect(rels).toContain("https://commons.wikimedia.org/wiki/File:Test.jpg");
    expect(rels).toContain("https://openverse.org/search/image?q=Jeddah%20skyline");
  }, 30_000);

  it("ignores photo ids find_photos never returned", async () => {
    const file = await renderDeck({ outline: { ...sampleOutline, coverPhoto: "none" }, language: "en", photos, website: "https://example.com", city: "Jeddah", date: new Date() });
    expect(await slideCount(file)).toBe(1 + 5 + sampleOutline.slides.length + 1);
  }, 30_000);

  it("builds the story-first Company Profile: cover, thirteen story slides and the closing slide", async () => {
    const file = await renderProfile({ language: "ar", city: "جدة", date: new Date() });
    expect(await slideCount(file)).toBe(15);
  }, 30_000);
});

describe("approvers", () => {
  afterEach(() => {
    delete process.env.PRESENTATION_APPROVERS;
  });

  it("defaults to the projects and AlHassan mailboxes", () => {
    expect(isApprover("Projects@applus.com.sa")).toBe(true);
    expect(isApprover("alhassan.alsayed@applus.com.sa")).toBe(true);
    expect(isApprover("salesman@applus.com.sa")).toBe(false);
  });

  it("reads the list from PRESENTATION_APPROVERS", () => {
    process.env.PRESENTATION_APPROVERS = "a@x.com, b@x.com";
    expect(isApprover("b@x.com")).toBe(true);
    expect(isApprover("projects@applus.com.sa")).toBe(false);
  });
});

describe("uploaded content", () => {
  const text = "Al Noor Medical Group runs three hospitals in Jeddah.";

  /** A minimal Word document with one paragraph. */
  async function docx() {
    const zip = new JSZip();
    zip.file("[Content_Types].xml", `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
    zip.file("_rels/.rels", `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
    zip.file("word/document.xml", `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`);
    return zip.generateAsync({ type: "arraybuffer" });
  }

  /** A one-page PDF with one line of text. */
  function pdf() {
    const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ];
    let body = "%PDF-1.4\n";
    const offsets = objects.map((o, i) => {
      const at = body.length;
      body += `${i + 1} 0 obj\n${o}\nendobj\n`;
      return at;
    });
    const xref = body.length;
    body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
    body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return body;
  }

  it("reads text, Word and PDF files", async () => {
    expect(await fileText(new File([text], "notes.txt"))).toBe(text);
    expect((await fileText(new File([await docx()], "Brief.DOCX")))?.trim()).toBe(text);
    expect((await fileText(new File([pdf()], "brief.pdf")))?.trim()).toBe(text);
  });

  it("ignores other file types", async () => {
    expect(await fileText(new File(["x"], "photo.png"))).toBeUndefined();
  });
});

describe("who can have a tailored presentation", () => {
  const lead = (estimatedPremium: number, commission: number | null, presentationAllowed = false) => ({ estimatedPremium, commission, presentationAllowed });

  it("needs the premium or the commission to reach its threshold", () => {
    expect(presentationEligible(lead(5_000_000, null), DEFAULT_THRESHOLDS)).toBe(true);
    expect(presentationEligible(lead(300_000, 100_000), DEFAULT_THRESHOLDS)).toBe(true);
    expect(presentationEligible(lead(4_999_999, 99_999), DEFAULT_THRESHOLDS)).toBe(false);
    expect(presentationEligible(lead(300_000, null), DEFAULT_THRESHOLDS)).toBe(false);
  });

  it("lets an admin's exception through, and follows changed thresholds", () => {
    expect(presentationEligible(lead(0, null, true), DEFAULT_THRESHOLDS)).toBe(true);
    expect(presentationEligible(lead(1_000_000, null), { premium: 1_000_000, commission: 50_000 })).toBe(true);
  });
});
