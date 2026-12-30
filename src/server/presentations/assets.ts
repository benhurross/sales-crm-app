import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** An image ready for PptxGenJS: a base64 data URL and its pixel size. */
export interface Picture {
  data: string;
  width: number;
  height: number;
}

const toPicture = async (png: Buffer): Promise<Picture> => {
  const { width = 1, height = 1 } = await sharp(png).metadata();
  return { data: `data:image/png;base64,${png.toString("base64")}`, width, height };
};

const cache = new Map<string, Promise<Picture>>();
const memo = (key: string, make: () => Promise<Picture>) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};

/** The AP Plus logo, colored for light slides or white for dark and photo slides. */
export const apLogo = (variant: "color" | "white") =>
  memo(`logo-${variant}`, async () => {
    const file = path.join(process.cwd(), "public/brand", variant === "color" ? "applus-logo.svg" : "applus-white.svg");
    let svg = await readFile(file, "utf8");
    if (variant === "white") svg = svg.replace(/opacity:\s*\.8;?/g, "");
    return toPicture(await sharp(Buffer.from(svg), { density: 200 }).resize({ width: 900 }).png().toBuffer());
  });

/** The AP Plus shield alone, in white, drawn faintly as a large mark on dark slides. */
export const apMark = () =>
  memo("mark", async () =>
    toPicture(
      await sharp(path.join(process.cwd(), "public/brand/ap_head.svg"), { density: 600 })
        .resize({ width: 900 })
        // keep 10% of the shield's opacity
        .composite([{ input: Buffer.from([255, 255, 255, 26]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }])
        .png()
        .toBuffer(),
    ),
  );

/** A Lucide icon drawn in one color. */
export const icon = (name: string, color: string) =>
  memo(`icon-${name}-${color}`, async () => {
    const svg = (await readFile(path.join(process.cwd(), "node_modules/lucide-static/icons", `${name}.svg`), "utf8"))
      .replace(/currentColor/g, `#${color}`)
      .replace(/stroke-width="2"/, 'stroke-width="1.75"');
    return toPicture(await sharp(Buffer.from(svg), { density: 1200 }).resize(160, 160).png().toBuffer());
  });

const MAX_BYTES = 20 * 1024 * 1024;

const downloads = new Map<string, Promise<Buffer>>();

async function fetchOnce(url: string): Promise<Response> {
  return fetch(url, { headers: { "User-Agent": "presentation-builder/1.0" }, signal: AbortSignal.timeout(30_000) });
}

/** Downloads a file once per process, waiting and retrying once when the host is throttling. */
function download(url: string): Promise<Buffer> {
  if (!downloads.has(url))
    downloads.set(
      url,
      (async () => {
        let res = await fetchOnce(url);
        if (res.status === 429) {
          await new Promise((r) => setTimeout(r, Math.min(Number(res.headers.get("retry-after")) || 5, 15) * 1000));
          res = await fetchOnce(url);
        }
        if (!res.ok) throw new Error(`Could not download ${url} (${res.status})`);
        const body = Buffer.from(await res.arrayBuffer());
        if (body.length > MAX_BYTES) throw new Error(`${url} is too large`);
        return body;
      })(),
    );
  const pending = downloads.get(url)!;
  pending.catch(() => downloads.delete(url));
  return pending;
}

/** Wikimedia Commons originals can be very large: use its standard 1920-pixel thumbnail instead. */
export function photoUrl(url: string): string {
  const m = url.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/);
  if (!m || /\.svg$/i.test(m[3])) return url;
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${m[3]}/1920px-${m[3]}`;
}

/** A photo cropped to fill a box of the given aspect ratio, at most 1800 pixels wide. */
export async function croppedPhoto(url: string, aspect: number): Promise<Picture> {
  const width = 1800;
  const jpeg = await sharp(await download(photoUrl(url)))
    .rotate()
    .resize(width, Math.round(width / aspect), { fit: "cover", position: "attention" })
    .jpeg({ quality: 82 })
    .toBuffer();
  return { data: `data:image/jpeg;base64,${jpeg.toString("base64")}`, width, height: Math.round(width / aspect) };
}

/**
 * The client's logo, only from the client's own website over HTTPS, so a deck outline
 * cannot make the server fetch an internal address.
 */
export async function clientLogo(url: string, website: string): Promise<Picture | undefined> {
  const logo = new URL(url);
  const site = new URL(website).hostname.replace(/^www\./, "");
  const host = logo.hostname;
  if (logo.protocol !== "https:" || !(host === site || host.endsWith(`.${site}`))) return undefined;
  const png = await sharp(await download(url), { density: 300 }).resize({ width: 600, withoutEnlargement: true }).png().toBuffer();
  return toPicture(png);
}
