import pptxgen from "pptxgenjs";
import { apLogo, apMark, clientLogo, croppedPhoto, icon, type Picture } from "./assets";
import { COPY, type DeckCopy, type DeckLanguage } from "./copy";
import type { Outline, Slide } from "./outline";
import { AP_THEME, INK, MUTED, RULE, mix, themeFrom, type Theme } from "./theme";

/** A free-licensed photo found for the deck, credited on its slide. */
export interface PhotoRef {
  /** What the photo should show, as Claude searched for it. */
  query: string;
  /** Absent when the photo search was unavailable: the slide gets a placeholder linking to a search. */
  url?: string;
  /** The photo's own page, where a person can download it. */
  page?: string;
  credit?: string;
}

/** A free-license photo search for the subject, for a person to pick a photo. */
const photoSearch = (query: string) => `https://openverse.org/search/image?q=${encodeURIComponent(query)}&license_type=commercial,modification`;

interface DeckBase {
  language: DeckLanguage;
  city: string;
  date: Date;
}

/** A client deck: Claude's outline around the AP Plus introduction. */
export interface DeckInput extends DeckBase {
  outline: Outline;
  photos: Map<string, PhotoRef>;
  /** The client's website; its logo is used only from that domain. */
  website?: string;
}

type PptSlide = ReturnType<pptxgen["addSlide"]>;

const W = 13.333;
const H = 7.5;
const M = 0.5;
const CW = W - 2 * M;
const TOP = 1.75;
const BOTTOM = 6.75;

/** Everything a slide needs to draw itself. */
interface Ctx {
  pres: pptxgen;
  rtl: boolean;
  copy: DeckCopy;
  base: DeckBase;
  /** Absent in the Company Profile, which has no client part. */
  outline?: Outline;
  photos: Map<string, PhotoRef>;
  footerText: string;
  client: Theme;
  clientLogo?: Picture;
  fonts: { head: string; body: string; serif: string };
  page: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TextOpts extends Box {
  size: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  face?: "head" | "body" | "serif";
  align?: "left" | "center" | "right";
  valign?: "top" | "middle" | "bottom";
  spacing?: number;
}

/** Mirrors a box horizontally for right-to-left decks. */
const mx = (ctx: Ctx, x: number, w: number) => (ctx.rtl ? W - x - w : x);

function text(ctx: Ctx, slide: PptSlide, value: string | pptxgen.TextProps[], o: TextOpts) {
  const start = ctx.rtl ? "right" : "left";
  const face = ctx.fonts[o.face ?? "body"];
  // runs keep only their own options, so each needs the font too
  const runs = typeof value === "string" ? value : value.map((r) => ({ ...r, options: { fontFace: face, ...r.options } }));
  slide.addText(runs, {
    x: mx(ctx, o.x, o.w),
    y: o.y,
    w: o.w,
    h: o.h,
    fontSize: o.size,
    fontFace: face,
    color: o.color ?? INK,
    bold: o.bold,
    italic: ctx.rtl ? false : o.italic,
    align: o.align === "center" ? "center" : o.align === "right" ? (ctx.rtl ? "left" : "right") : start,
    valign: o.valign ?? "top",
    margin: 0,
    lineSpacingMultiple: o.spacing ?? 1.1,
    rtlMode: ctx.rtl,
    lang: ctx.rtl ? "ar-SA" : "en-US",
  });
}

function rect(ctx: Ctx, slide: PptSlide, b: Box, fill: string, transparency = 0) {
  slide.addShape(ctx.pres.ShapeType.rect, { x: mx(ctx, b.x, b.w), y: b.y, w: b.w, h: b.h, fill: { color: fill, transparency }, line: { type: "none" } });
}

function line(ctx: Ctx, slide: PptSlide, x: number, y: number, w: number, color = RULE, width = 0.75) {
  slide.addShape(ctx.pres.ShapeType.line, { x: mx(ctx, x, w), y, w, h: 0, line: { color, width } });
}

function image(ctx: Ctx, slide: PptSlide, pic: Picture, b: Box) {
  slide.addImage({ data: pic.data, x: mx(ctx, b.x, b.w), y: b.y, w: b.w, h: b.h });
}

/** An image scaled to a height, its left edge (or right, in Arabic) at x. */
function imageByHeight(ctx: Ctx, slide: PptSlide, pic: Picture, x: number, y: number, h: number) {
  const w = (h * pic.width) / pic.height;
  image(ctx, slide, pic, { x, y, w, h });
  return w;
}

async function iconAt(ctx: Ctx, slide: PptSlide, name: string, color: string, x: number, y: number, size: number) {
  image(ctx, slide, await icon(name, color), { x, y, w: size, h: size });
}

/** Downloads a photo for a box; undefined when there is none or its host refuses the server. */
async function loadPhoto(ref: PhotoRef | undefined, aspect: number) {
  if (!ref?.url) return undefined;
  return croppedPhoto(ref.url, aspect).catch((err) => void console.error(`Photo ${ref.url} not downloaded:`, err));
}

/** The link that lets a person add a photo the server could not: the photo's page, or a search for one. */
function photoLink(ctx: Ctx, ref: PhotoRef, color: string): pptxgen.TextProps {
  const url = ref.page ?? ref.url ?? photoSearch(ref.query);
  const label = ref.page || ref.url ? ctx.copy.placeholder.open : ctx.copy.placeholder.find;
  return { text: label, options: { hyperlink: { url, tooltip: url }, color, bold: true } };
}

/** A photo in a box, or a placeholder frame that says what belongs there and links to it. */
async function photo(ctx: Ctx, slide: PptSlide, id: string, b: Box, creditColor = MUTED) {
  const ref = ctx.photos.get(id)!;
  const pic = await loadPhoto(ref, b.w / b.h);
  if (pic) {
    image(ctx, slide, pic, b);
    text(ctx, slide, `${ctx.copy.photo}: ${ref.credit}`, { x: b.x, y: b.y + b.h + 0.04, w: b.w, h: 0.2, size: 6.5, color: creditColor, align: "right" });
    return;
  }
  const theme = ctx.client;
  slide.addShape(ctx.pres.ShapeType.rect, { x: mx(ctx, b.x, b.w), y: b.y, w: b.w, h: b.h, fill: { color: theme.tint }, line: { color: mix(theme.primary, "FFFFFF", 0.5), width: 1, dashType: "dash" } });
  const icon = 0.5;
  const top = b.y + b.h / 2 - 0.75;
  await iconAt(ctx, slide, "image-plus", theme.primary, b.x + (b.w - icon) / 2, top, icon);
  text(ctx, slide, `${ctx.copy.placeholder.label}: ${ref.query}`, { x: b.x + 0.2, y: top + 0.65, w: b.w - 0.4, h: 0.5, size: 11, color: INK, align: "center" });
  text(ctx, slide, [photoLink(ctx, ref, theme.primary)], { x: b.x + 0.2, y: top + 1.15, w: b.w - 0.4, h: 0.3, size: 10.5, align: "center" });
}

/** A full-bleed photo for the cover or the closing slide; without it, a note in the corner links to it. */
async function backdrop(ctx: Ctx, id: string | undefined, overlay: number) {
  const ref = id ? ctx.photos.get(id) : undefined;
  const pic = await loadPhoto(ref, W / H);
  if (!pic) {
    const slide = await darkSlide(ctx, ctx.client.dark);
    if (ref)
      text(ctx, slide, [{ text: `${ctx.copy.placeholder.label}: ${ref.query}  ` }, photoLink(ctx, ref, "FFFFFF")], { x: W - M - 6, y: 0.5, w: 6, h: 0.3, size: 9, color: SOFT, align: "right" });
    return slide;
  }
  const slide = ctx.pres.addSlide();
  slide.background = { color: ctx.client.dark };
  image(ctx, slide, pic, { x: 0, y: 0, w: W, h: H });
  text(ctx, slide, `${ctx.copy.photo}: ${ref!.credit}`, { x: 0, y: H - 0.2, w: W - 0.1, h: 0.2, size: 6.5, color: "D0D5DA", align: "right" });
  rect(ctx, slide, { x: 0, y: 0, w: W, h: H }, ctx.client.dark, overlay);
  return slide;
}

function header(ctx: Ctx, slide: PptSlide, theme: Theme, kicker: string, title: string, size = 23) {
  text(ctx, slide, kicker, { x: M, y: 0.38, w: CW, h: 0.25, size: 10, bold: true, color: theme.accent, face: "head" });
  text(ctx, slide, title, { x: M, y: 0.66, w: CW - 1.2, h: 0.95, size, bold: true, face: "head", spacing: 1.0 });
}

async function footer(ctx: Ctx, slide: PptSlide, theme: Theme, source?: string) {
  ctx.page++;
  if (source) text(ctx, slide, source, { x: M, y: 6.78, w: CW, h: 0.2, size: 7, italic: true, color: MUTED });
  text(ctx, slide, String(ctx.page), { x: M, y: 7.06, w: 0.3, h: 0.2, size: 7.5, bold: true, color: theme.primary });
  text(ctx, slide, ctx.footerText, { x: M + 0.35, y: 7.06, w: 7, h: 0.2, size: 7, color: MUTED });
  // logos at the far end: AP Plus, then the client's
  const h = 0.34;
  const ap = await apLogo("color");
  const apW = (h * ap.width) / ap.height;
  image(ctx, slide, ap, { x: W - M - apW, y: 6.98, w: apW, h });
  if (ctx.clientLogo) {
    const cw = Math.min((h * ctx.clientLogo.width) / ctx.clientLogo.height, 1.6);
    image(ctx, slide, ctx.clientLogo, { x: W - M - apW - 0.25 - cw, y: 6.98, w: cw, h: (cw * ctx.clientLogo.height) / ctx.clientLogo.width });
  }
}

const light = (color: string) => mix(color, "FFFFFF", 0.5);

async function numbered(ctx: Ctx, slide: PptSlide, theme: Theme, n: number, b: Box, heading: string, body: string) {
  text(ctx, slide, String(n), { x: b.x, y: b.y, w: 0.35, h: 0.35, size: 16, bold: true, color: theme.accent, face: "head" });
  text(ctx, slide, heading, { x: b.x + 0.45, y: b.y + 0.02, w: b.w - 0.45, h: 0.3, size: 12, bold: true, face: "head" });
  text(ctx, slide, body, { x: b.x + 0.45, y: b.y + 0.36, w: b.w - 0.45, h: b.h - 0.36, size: 10.5, color: MUTED });
}

async function iconCard(ctx: Ctx, slide: PptSlide, theme: Theme, b: Box, c: { icon: string; heading: string; text: string }) {
  await iconAt(ctx, slide, c.icon, theme.primary, b.x, b.y, 0.36);
  text(ctx, slide, c.heading, { x: b.x + 0.52, y: b.y + 0.02, w: b.w - 0.52, h: 0.3, size: 12, bold: true, face: "head" });
  text(ctx, slide, c.text, { x: b.x + 0.52, y: b.y + 0.34, w: b.w - 0.52, h: b.h - 0.34, size: 10.5, color: MUTED });
}

function callout(ctx: Ctx, slide: PptSlide, theme: Theme, b: Box, label: string, body: string) {
  rect(ctx, slide, b, theme.tint);
  text(ctx, slide, [{ text: `${label}: `, options: { bold: true, color: theme.primary } }, { text: body }], { x: b.x + 0.25, y: b.y, w: b.w - 0.5, h: b.h, size: 11, valign: "middle" });
}

// ---------- the AP Plus story: cover, company slides and closing ----------

const NAVY = AP_THEME.dark;
const BLUE = AP_THEME.primary;
const SKY = "8DB8FF";
const SOFT = "C9D6EC";

/** The repeated motif: an icon in a filled circle. */
async function circleIcon(ctx: Ctx, slide: PptSlide, name: string, x: number, y: number, size: number, bg: string, fg: string) {
  slide.addShape(ctx.pres.ShapeType.ellipse, { x: mx(ctx, x, size), y, w: size, h: size, fill: { color: bg }, line: { type: "none" } });
  const s = size * 0.52;
  await iconAt(ctx, slide, name, fg, x + (size - s) / 2, y + (size - s) / 2, s);
}

/** A dark slide, AP Plus navy unless given the client's color, with the faint AP Plus shield in the far corner. */
async function darkSlide(ctx: Ctx, color = NAVY) {
  const slide = ctx.pres.addSlide();
  slide.background = { color };
  const h = 5.6;
  image(ctx, slide, await apMark(), { x: W - 4.3, y: H - h + 0.6, w: h * (110.3 / 126.2), h });
  return slide;
}

function darkHeader(ctx: Ctx, slide: PptSlide, kicker: string, title: string) {
  text(ctx, slide, kicker, { x: M, y: 0.38, w: CW, h: 0.25, size: 10, bold: true, color: SKY, face: "head" });
  text(ctx, slide, title, { x: M, y: 0.66, w: CW - 1.2, h: 0.95, size: 24, bold: true, color: "FFFFFF", face: "head", spacing: 1.0 });
}

async function darkFooter(ctx: Ctx, slide: PptSlide) {
  ctx.page++;
  text(ctx, slide, String(ctx.page), { x: M, y: 7.06, w: 0.3, h: 0.2, size: 7.5, bold: true, color: SKY });
  text(ctx, slide, ctx.footerText, { x: M + 0.35, y: 7.06, w: 7, h: 0.2, size: 7, color: SOFT });
  const ap = await apLogo("white");
  const h = 0.34;
  const w = (h * ap.width) / ap.height;
  image(ctx, slide, ap, { x: W - M - w, y: 6.98, w, h });
}

async function cover(ctx: Ctx) {
  const { outline } = ctx;
  const { city, date } = ctx.base;
  const p = ctx.copy.profile;
  const slide = await backdrop(ctx, outline?.coverPhoto, 30);
  imageByHeight(ctx, slide, await apLogo("white"), M, 0.45, 0.6);
  if (ctx.clientLogo) {
    const h = 0.75;
    const w = Math.min((h * ctx.clientLogo.width) / ctx.clientLogo.height, 3);
    rect(ctx, slide, { x: M, y: 1.75, w: w + 0.4, h: h + 0.3 }, "FFFFFF");
    image(ctx, slide, ctx.clientLogo, { x: M + 0.2, y: 1.9, w, h: (w * ctx.clientLogo.height) / ctx.clientLogo.width });
  }
  if (outline) {
    text(ctx, slide, outline.title, { x: M, y: 3.05, w: 9.5, h: 0.85, size: 38, bold: true, color: "FFFFFF", face: "head" });
    text(ctx, slide, outline.subtitle, { x: M, y: 3.95, w: 8.5, h: 0.85, size: 17, italic: true, color: "FFFFFF", face: "serif" });
    text(ctx, slide, ctx.copy.preparedFor(outline.clientName), { x: M, y: 4.95, w: 9, h: 0.3, size: 12, color: mix(ctx.client.accent, "FFFFFF", 0.65) });
  } else {
    text(ctx, slide, p.kicker, { x: M, y: 2.35, w: 8, h: 0.3, size: 12, bold: true, color: SKY, face: "head" });
    text(ctx, slide, p.title, { x: M, y: 2.75, w: 8.6, h: 1.75, size: 40, bold: true, color: "FFFFFF", face: "head", spacing: 1.0 });
    text(ctx, slide, p.subtitle, { x: M, y: 4.65, w: 8.2, h: 0.5, size: 17, italic: true, color: SOFT, face: "serif" });
  }
  text(ctx, slide, ctx.copy.presentedBy, { x: M, y: 6.25, w: 9, h: 0.25, size: 10.5, bold: true, color: "FFFFFF" });
  text(ctx, slide, `${city}, ${ctx.copy.months[date.getMonth()]} ${date.getFullYear()}`, { x: M, y: 6.55, w: 9, h: 0.25, size: 10, color: "FFFFFF" });
  ctx.page++;
}

/** Opens the story with the client's question, before AP Plus says anything about itself. */
async function question(ctx: Ctx) {
  const c = ctx.copy.question;
  const slide = ctx.pres.addSlide();
  const panel = 6.1;
  rect(ctx, slide, { x: 0, y: 0, w: panel, h: H }, NAVY);
  text(ctx, slide, c.kicker, { x: M, y: 0.8, w: panel - 1, h: 0.3, size: 11, bold: true, color: SKY, face: "head" });
  text(ctx, slide, c.quote, { x: M, y: 1.35, w: panel - 1, h: 2.6, size: 30, italic: true, color: "FFFFFF", face: "serif", spacing: 1.05 });
  text(ctx, slide, c.lead, { x: M, y: 3.85, w: panel - 1, h: 2.0, size: 13, color: SOFT, spacing: 1.3 });
  const x = panel + 0.7;
  const w = W - M - x;
  for (const [i, e] of c.exposures.entries()) {
    const y = 0.9 + i * 1.45;
    await circleIcon(ctx, slide, e.icon, x, y, 0.75, AP_THEME.tint, BLUE);
    text(ctx, slide, e.heading, { x: x + 1.0, y: y + 0.02, w: w - 1.0, h: 0.35, size: 16, bold: true, face: "head" });
    text(ctx, slide, e.text, { x: x + 1.0, y: y + 0.42, w: w - 1.0, h: 0.75, size: 12.5, color: MUTED });
  }
  rect(ctx, slide, { x, y: 5.4, w, h: 0.95 }, BLUE);
  text(ctx, slide, c.answer, { x: x + 0.35, y: 5.4, w: w - 0.7, h: 0.95, size: 15, bold: true, color: "FFFFFF", valign: "middle", face: "head" });
  ctx.page++;
  text(ctx, slide, String(ctx.page), { x: M, y: 7.06, w: 0.3, h: 0.2, size: 7.5, bold: true, color: SKY });
}

async function whoWeAre(ctx: Ctx) {
  const c = ctx.copy.whoWeAre;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  text(ctx, slide, c.text, { x: M, y: TOP + 0.15, w: 6.1, h: 4.6, size: 14, spacing: 1.3 });
  const x = 7.5;
  const step = 0.95;
  slide.addShape(ctx.pres.ShapeType.line, { x: mx(ctx, x + 0.09, 0), y: TOP + 0.3, w: 0, h: step * (c.journey.length - 1), line: { color: RULE, width: 1.5 } });
  c.journey.forEach((j, i) => {
    const y = TOP + 0.12 + i * step;
    const last = i === c.journey.length - 1;
    slide.addShape(ctx.pres.ShapeType.ellipse, { x: mx(ctx, x, 0.18), y: y + 0.1, w: 0.18, h: 0.18, fill: { color: last ? NAVY : BLUE }, line: { type: "none" } });
    text(ctx, slide, j.year, { x: x + 0.45, y, w: 1.1, h: 0.38, size: 18, bold: true, color: BLUE, face: "head" });
    text(ctx, slide, j.text, { x: x + 1.55, y: y + 0.04, w: W - M - x - 1.55, h: 0.7, size: 12, color: INK });
  });
  await footer(ctx, slide, AP_THEME);
}

async function numbers(ctx: Ctx) {
  const c = ctx.copy.numbers;
  const slide = await darkSlide(ctx);
  darkHeader(ctx, slide, c.kicker, c.title);
  const colW = CW / 3;
  c.stats.forEach((s, i) => {
    const x = M + (i % 3) * colW;
    const y = 2.0 + Math.floor(i / 3) * 2.3;
    line(ctx, slide, x, y, colW - 0.5, "2F4F8F", 1);
    text(ctx, slide, s.value, { x, y: y + 0.2, w: colW - 0.5, h: 0.85, size: 44, bold: true, color: "FFFFFF", face: "head" });
    text(ctx, slide, s.label, { x, y: y + 1.08, w: colW - 0.5, h: 0.32, size: 14, bold: true, color: SKY });
    text(ctx, slide, s.note, { x, y: y + 1.42, w: colW - 0.5, h: 0.3, size: 11, color: SOFT });
  });
  await darkFooter(ctx, slide);
}

async function values(ctx: Ctx) {
  const c = ctx.copy.values;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  rect(ctx, slide, { x: M, y: TOP, w: 4.5, h: 4.9 }, NAVY);
  [c.vision, c.mission].forEach(([label, body], i) => {
    const y = TOP + 0.35 + i * 2.35;
    text(ctx, slide, label, { x: M + 0.35, y, w: 3.8, h: 0.3, size: 11, bold: true, color: SKY });
    text(ctx, slide, body, { x: M + 0.35, y: y + 0.4, w: 3.8, h: 1.6, size: 15, italic: true, color: "FFFFFF", face: "serif", spacing: 1.2 });
  });
  for (const [i, v] of c.values.entries()) {
    const b = { x: 5.55 + (i % 2) * 3.75, y: TOP + 0.15 + Math.floor(i / 2) * 2.45, w: 3.4 };
    await circleIcon(ctx, slide, v.icon, b.x, b.y, 0.65, AP_THEME.tint, BLUE);
    text(ctx, slide, v.heading, { x: b.x, y: b.y + 0.82, w: b.w, h: 0.35, size: 15, bold: true, face: "head" });
    text(ctx, slide, v.text, { x: b.x, y: b.y + 1.2, w: b.w, h: 0.95, size: 11, color: MUTED });
  }
  await footer(ctx, slide, AP_THEME);
}

async function process(ctx: Ctx) {
  const c = ctx.copy.process;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const colW = CW / 4;
  const size = 0.95;
  const y = TOP + 0.3;
  for (const [i, s] of c.stages.entries()) {
    const x = M + i * colW;
    if (i < c.stages.length - 1) line(ctx, slide, x + size + 0.15, y + size / 2, colW - size - 0.3, RULE, 1.5);
    await circleIcon(ctx, slide, s.icon, x, y, size, i === c.stages.length - 1 ? NAVY : BLUE, "FFFFFF");
    text(ctx, slide, `0${i + 1}`, { x, y: y + size + 0.3, w: colW - 0.4, h: 0.3, size: 12, bold: true, color: BLUE, face: "head" });
    text(ctx, slide, s.heading, { x, y: y + size + 0.62, w: colW - 0.4, h: 0.4, size: 16, bold: true, face: "head" });
    text(ctx, slide, s.text, { x, y: y + size + 1.08, w: colW - 0.45, h: 1.2, size: 12, color: MUTED, spacing: 1.2 });
  }
  rect(ctx, slide, { x: M, y: 5.75, w: CW, h: 0.8 }, AP_THEME.tint);
  await iconAt(ctx, slide, "calendar-sync", BLUE, M + 0.3, 5.95, 0.4);
  text(ctx, slide, c.review, { x: M + 0.95, y: 5.75, w: CW - 1.3, h: 0.8, size: 13, color: INK, valign: "middle" });
  await footer(ctx, slide, AP_THEME);
}

async function valueSlide(ctx: Ctx) {
  const c = ctx.copy.value;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const colW = (CW - 0.5) / 2;
  for (const [i, item] of c.items.entries()) {
    const x = M + (i % 2) * (colW + 0.5);
    const y = TOP + Math.floor(i / 2) * 0.98;
    await circleIcon(ctx, slide, item.icon, x, y, 0.6, AP_THEME.tint, BLUE);
    text(ctx, slide, item.heading, { x: x + 0.8, y: y + 0.02, w: colW - 0.8, h: 0.3, size: 13.5, bold: true, face: "head" });
    text(ctx, slide, item.text, { x: x + 0.8, y: y + 0.34, w: colW - 0.8, h: 0.5, size: 11, color: MUTED });
  }
  await footer(ctx, slide, AP_THEME);
}

async function desks(ctx: Ctx) {
  const c = ctx.copy.desks;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const w = (CW - 0.4) / 2;
  for (const [i, d] of c.desks.entries()) {
    const dark = i === 1;
    const x = M + i * (w + 0.4);
    const b = { x, y: TOP, w, h: 4.9 };
    rect(ctx, slide, b, dark ? NAVY : AP_THEME.tint);
    const ink = dark ? "FFFFFF" : INK;
    await circleIcon(ctx, slide, d.icon, x + 0.4, TOP + 0.4, 0.7, dark ? BLUE : "FFFFFF", dark ? "FFFFFF" : BLUE);
    text(ctx, slide, d.name, { x: x + 1.3, y: TOP + 0.5, w: w - 1.7, h: 0.5, size: 18, bold: true, color: ink, face: "head", valign: "middle" });
    text(ctx, slide, d.lead, { x: x + 0.4, y: TOP + 1.35, w: w - 0.8, h: 0.75, size: 13.5, italic: true, color: dark ? SOFT : BLUE, face: "serif" });
    for (const [j, p] of d.points.entries()) {
      const y = TOP + 2.25 + j * 0.62;
      await iconAt(ctx, slide, "check", dark ? SKY : BLUE, x + 0.4, y + 0.02, 0.24);
      text(ctx, slide, p, { x: x + 0.8, y, w: w - 1.2, h: 0.58, size: 12, color: ink });
    }
  }
  await footer(ctx, slide, AP_THEME);
}

async function products(ctx: Ctx) {
  const c = ctx.copy.products;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const chartW = 4.9;
  const lines = [...c.lines].reverse();
  slide.addChart(ctx.pres.ChartType.bar, [{ name: c.chartTitle, labels: lines.map((l) => l.name), values: lines.map((l) => l.count) }], {
    x: mx(ctx, M, chartW),
    y: TOP,
    w: chartW,
    h: 4.3,
    barDir: "bar",
    barGapWidthPct: 45,
    chartColors: [BLUE],
    showValue: true,
    dataLabelColor: INK,
    dataLabelFontSize: 11,
    dataLabelFontBold: true,
    dataLabelFontFace: ctx.fonts.head,
    dataLabelPosition: "outEnd",
    catAxisLabelColor: INK,
    catAxisLabelFontSize: 10.5,
    catAxisLabelFontFace: ctx.fonts.body,
    catAxisLineShow: false,
    valAxisHidden: true,
    valGridLine: { style: "none" },
    catGridLine: { style: "none" },
    showLegend: false,
    showTitle: true,
    title: c.chartTitle,
    titleFontSize: 11,
    titleColor: MUTED,
    titleFontFace: ctx.fonts.body,
  });
  const x = M + chartW + 0.5;
  const w = W - M - x;
  c.lines.forEach((l, i) => {
    const y = TOP + 0.05 + i * 0.6;
    text(ctx, slide, [{ text: `${l.name}  `, options: { bold: true, color: INK } }, { text: String(l.count), options: { bold: true, color: BLUE } }], { x, y, w, h: 0.26, size: 12, face: "head" });
    text(ctx, slide, l.examples, { x, y: y + 0.27, w, h: 0.28, size: 10.5, color: MUTED });
  });
  rect(ctx, slide, { x: M, y: 6.0, w: CW, h: 0.62 }, AP_THEME.tint);
  await iconAt(ctx, slide, "compass", BLUE, M + 0.25, 6.12, 0.38);
  text(ctx, slide, c.industries, { x: M + 0.85, y: 6.0, w: CW - 1.1, h: 0.62, size: 12, valign: "middle" });
  await footer(ctx, slide, AP_THEME);
}

async function programs(ctx: Ctx) {
  const c = ctx.copy.programs;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const w = (CW - 0.8) / 3;
  const icons = ["shield-check", "sliders-horizontal", "piggy-bank"];
  for (const [i, p] of c.packages.entries()) {
    const dark = i === 0;
    const x = M + i * (w + 0.4);
    rect(ctx, slide, { x, y: TOP, w, h: 4.9 }, dark ? NAVY : AP_THEME.tint);
    await circleIcon(ctx, slide, icons[i], x + 0.4, TOP + 0.4, 0.7, dark ? BLUE : "FFFFFF", dark ? "FFFFFF" : BLUE);
    text(ctx, slide, `${c.label} ${p.name}`, { x: x + 0.4, y: TOP + 1.4, w: w - 0.8, h: 0.6, size: 28, bold: true, color: dark ? "FFFFFF" : BLUE, face: "head" });
    text(ctx, slide, p.title, { x: x + 0.4, y: TOP + 2.05, w: w - 0.8, h: 0.4, size: 16, bold: true, color: dark ? SKY : INK, face: "head" });
    text(ctx, slide, p.text, { x: x + 0.4, y: TOP + 2.6, w: w - 0.8, h: 2.0, size: 12.5, color: dark ? SOFT : MUTED, spacing: 1.25 });
  }
  await footer(ctx, slide, AP_THEME);
}

async function market(ctx: Ctx) {
  const c = ctx.copy.market;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const w = (CW - 0.4) / 2;
  for (const [i, r] of c.rules.entries()) {
    const x = M + (i % 2) * (w + 0.4);
    const y = TOP + Math.floor(i / 2) * 2.5;
    rect(ctx, slide, { x, y, w, h: 2.2 }, AP_THEME.tint);
    await circleIcon(ctx, slide, r.icon, x + 0.35, y + 0.35, 0.65, "FFFFFF", BLUE);
    text(ctx, slide, r.heading, { x: x + 1.2, y: y + 0.38, w: w - 1.55, h: 0.6, size: 15, bold: true, face: "head", valign: "middle" });
    text(ctx, slide, r.text, { x: x + 1.2, y: y + 1.05, w: w - 1.55, h: 1.0, size: 12, color: MUTED, spacing: 1.2 });
  }
  await footer(ctx, slide, AP_THEME);
}

async function proof(ctx: Ctx) {
  const c = ctx.copy.proof;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const colW = CW / 4;
  c.stats.forEach((s, i) => {
    const x = M + i * colW;
    text(ctx, slide, s.value, { x, y: TOP + 0.3, w: colW - 0.3, h: 0.85, size: 36, bold: true, color: BLUE, face: "head" });
    text(ctx, slide, s.label, { x, y: TOP + 1.2, w: colW - 0.45, h: 0.75, size: 13, color: MUTED });
  });
  rect(ctx, slide, { x: M, y: 4.3, w: CW, h: 2.2 }, NAVY);
  await iconAt(ctx, slide, "quote", SKY, M + 0.45, 4.6, 0.5);
  text(ctx, slide, c.quote, { x: M + 1.3, y: 4.3, w: CW - 2.0, h: 2.2, size: 19, italic: true, color: "FFFFFF", face: "serif", valign: "middle", spacing: 1.2 });
  await footer(ctx, slide, AP_THEME);
}

async function governance(ctx: Ctx) {
  const c = ctx.copy.governance;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const colW = CW / 4;
  for (const [i, b] of c.badges.entries()) {
    const x = M + i * colW;
    await circleIcon(ctx, slide, b.icon, x, TOP + 0.1, 0.8, BLUE, "FFFFFF");
    text(ctx, slide, b.heading, { x, y: TOP + 1.1, w: colW - 0.35, h: 0.35, size: 15, bold: true, face: "head" });
    text(ctx, slide, b.text, { x, y: TOP + 1.5, w: colW - 0.4, h: 1.0, size: 11.5, color: MUTED, spacing: 1.2 });
  }
  rect(ctx, slide, { x: M, y: 4.55, w: CW, h: 1.35 }, AP_THEME.tint);
  text(ctx, slide, c.policy, { x: M + 0.4, y: 4.55, w: CW - 0.8, h: 1.35, size: 16, italic: true, color: NAVY, face: "serif", valign: "middle", spacing: 1.2 });
  text(ctx, slide, c.registration, { x: M, y: 6.15, w: CW, h: 0.3, size: 10.5, color: MUTED });
  await footer(ctx, slide, AP_THEME);
}

async function team(ctx: Ctx) {
  const c = ctx.copy.team;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, AP_THEME, c.kicker, c.title, 24);
  const w = (CW - 0.8) / 3;
  c.people.forEach((p, i) => {
    const x = M + i * (w + 0.4);
    rect(ctx, slide, { x, y: TOP, w, h: 4.7 }, AP_THEME.tint);
    slide.addShape(ctx.pres.ShapeType.ellipse, { x: mx(ctx, x + 0.4, 1.1), y: TOP + 0.45, w: 1.1, h: 1.1, fill: { color: NAVY }, line: { type: "none" } });
    text(ctx, slide, p.initials, { x: x + 0.4, y: TOP + 0.45, w: 1.1, h: 1.1, size: 22, bold: true, color: "FFFFFF", face: "head", align: "center", valign: "middle" });
    text(ctx, slide, p.name, { x: x + 0.4, y: TOP + 1.85, w: w - 0.8, h: 0.4, size: 17, bold: true, face: "head" });
    text(ctx, slide, p.role, { x: x + 0.4, y: TOP + 2.28, w: w - 0.8, h: 0.3, size: 12, bold: true, color: BLUE });
    text(ctx, slide, p.text, { x: x + 0.4, y: TOP + 2.75, w: w - 0.8, h: 1.7, size: 12, color: MUTED, spacing: 1.25 });
  });
  await footer(ctx, slide, AP_THEME);
}

async function closing(ctx: Ctx) {
  const { outline } = ctx;
  const c = ctx.copy.closing;
  const slide = await backdrop(ctx, outline?.closingPhoto, 22);
  imageByHeight(ctx, slide, await apLogo("white"), M, 0.45, 0.6);
  const accent = outline ? light(ctx.client.accent) : SKY;
  text(ctx, slide, c.thankYou, { x: M, y: 1.75, w: 8, h: 0.4, size: 16, bold: true, color: accent, face: "head" });
  text(ctx, slide, c.title, { x: M, y: 2.2, w: 10, h: 0.9, size: 44, bold: true, color: "FFFFFF", face: "head" });
  text(ctx, slide, outline?.closingLine ?? c.line, { x: M, y: 3.2, w: 10, h: 0.6, size: 18, italic: true, color: SOFT, face: "serif" });
  const colW = CW / 3;
  for (const [i, k] of c.contacts.entries()) {
    const x = M + (i % 3) * colW;
    const y = 4.6 + Math.floor(i / 3) * 0.95;
    await iconAt(ctx, slide, k.icon, accent, x, y, 0.3);
    text(ctx, slide, k.value, { x: x + 0.45, y: y - 0.02, w: colW - 0.6, h: 0.28, size: 12, bold: true, color: "FFFFFF" });
    text(ctx, slide, k.label, { x: x + 0.45, y: y + 0.28, w: colW - 0.6, h: 0.45, size: 9.5, color: SOFT });
  }
  ctx.page++;
}

// ---------- client slides ----------

async function clientSlide(ctx: Ctx, s: Slide) {
  const t = ctx.client;
  const slide = ctx.pres.addSlide();
  header(ctx, slide, t, s.kicker, s.title);
  switch (s.type) {
    case "summary": {
      const n = s.columns.length;
      const colW = (CW - 0.4 * (n - 1)) / n;
      const bottom = s.callout ? 5.45 : BOTTOM;
      s.columns.forEach((col, i) => {
        const x = M + i * (colW + 0.4);
        text(ctx, slide, col.heading, { x, y: TOP, w: colW, h: 0.3, size: 12.5, bold: true, color: t.primary, face: "head" });
        line(ctx, slide, x, TOP + 0.38, colW, t.primary, 1);
        const rowH = Math.min(0.9, (bottom - TOP - 0.55) / col.items.length);
        col.items.forEach((item, j) => {
          const y = TOP + 0.55 + j * rowH;
          if (col.numbered) {
            text(ctx, slide, String(j + 1), { x, y, w: 0.3, h: 0.3, size: 12, bold: true, color: t.accent, face: "head" });
            text(ctx, slide, item, { x: x + 0.35, y, w: colW - 0.35, h: rowH - 0.05, size: 10.5, color: MUTED });
          } else text(ctx, slide, item, { x, y, w: colW, h: rowH - 0.05, size: 10.5, color: MUTED });
        });
      });
      if (s.callout) callout(ctx, slide, t, { x: M, y: 5.65, w: CW, h: 0.85 }, s.callout.label, s.callout.text);
      break;
    }
    case "cards": {
      let top = TOP;
      if (s.lead) {
        text(ctx, slide, s.lead, { x: M, y: TOP, w: s.panel ? 7.6 : CW, h: 0.6, size: 12, color: MUTED });
        top += 0.75;
      }
      const areaW = s.panel ? 7.6 : CW;
      const n = s.cards.length;
      const cols = s.panel ? 2 : n <= 4 ? n : n <= 6 ? 3 : 4;
      const rows = Math.ceil(n / cols);
      const colW = (areaW - 0.35 * (cols - 1)) / cols;
      const rowH = Math.min(1.6, (BOTTOM - top) / rows);
      for (const [i, c] of s.cards.entries()) {
        const x = M + (i % cols) * (colW + 0.35);
        const y = top + Math.floor(i / cols) * rowH;
        await iconCard(ctx, slide, t, { x, y, w: colW, h: rowH - 0.2 }, c);
        if (Math.floor(i / cols) < rows - 1) line(ctx, slide, x, y + rowH - 0.12, colW);
      }
      if (s.panel) {
        const b = { x: 8.6, y: TOP, w: W - M - 8.6, h: BOTTOM - TOP };
        rect(ctx, slide, b, t.tint);
        text(ctx, slide, s.panel.heading, { x: b.x + 0.3, y: b.y + 0.3, w: b.w - 0.6, h: 0.3, size: 10, bold: true, color: t.accent });
        text(
          ctx,
          slide,
          s.panel.items.map((item) => ({ text: item, options: { breakLine: true } })),
          { x: b.x + 0.3, y: b.y + 0.7, w: b.w - 0.6, h: 2.6, size: 11.5, bold: true, color: t.primary, spacing: 1.3 },
        );
        if (s.panel.stat) {
          line(ctx, slide, b.x + 0.3, b.y + 3.55, b.w - 0.6);
          text(ctx, slide, s.panel.stat.value, { x: b.x + 0.3, y: b.y + 3.75, w: b.w - 0.6, h: 0.6, size: 30, bold: true, color: t.primary, face: "head" });
          text(ctx, slide, s.panel.stat.label, { x: b.x + 0.3, y: b.y + 4.4, w: b.w - 0.6, h: 0.5, size: 10.5, color: MUTED });
        }
      }
      break;
    }
    case "table": {
      const lead = s.numbered ? 0.45 : 0;
      const firstW = s.columns.length === 2 ? 3.6 : 2.8;
      const restW = (CW - lead - firstW) / (s.columns.length - 1);
      const colX = (i: number) => M + lead + (i === 0 ? 0 : firstW + (i - 1) * restW);
      const colW = (i: number) => (i === 0 ? firstW : restW) - 0.3;
      s.columns.forEach((c, i) => text(ctx, slide, c, { x: colX(i), y: TOP, w: colW(i), h: 0.3, size: 9.5, bold: true, color: MUTED }));
      line(ctx, slide, M, TOP + 0.38, CW, t.primary, 1.25);
      const rowH = Math.min(0.95, (BOTTOM - TOP - 0.55) / s.rows.length);
      s.rows.forEach((row, r) => {
        const y = TOP + 0.55 + r * rowH;
        if (s.numbered) text(ctx, slide, String(r + 1), { x: M, y, w: 0.35, h: 0.35, size: 15, bold: true, color: t.accent, face: "head" });
        row.slice(0, s.columns.length).forEach((cell, i) =>
          text(ctx, slide, cell, { x: colX(i), y: y + 0.03, w: colW(i), h: rowH - 0.15, size: i === 0 ? 11.5 : 10, bold: i === 0, color: i === 0 ? INK : MUTED, face: i === 0 ? "head" : "body" }),
        );
        if (r < s.rows.length - 1) line(ctx, slide, M, y + rowH - 0.08, CW);
      });
      break;
    }
    case "comparison": {
      const labelW = 2.3;
      const todayX = M + labelW;
      const panelX = 8.3;
      const panelW = W - M - panelX;
      rect(ctx, slide, { x: panelX, y: TOP - 0.05, w: panelW, h: BOTTOM - TOP + 0.05 }, t.dark);
      text(ctx, slide, s.todayLabel, { x: todayX, y: TOP + 0.15, w: 5, h: 0.35, size: 14, bold: true, color: MUTED, face: "head" });
      text(ctx, slide, s.proposedLabel, { x: panelX + 0.3, y: TOP + 0.15, w: panelW - 0.6, h: 0.35, size: 14, bold: true, color: light(t.accent), face: "head" });
      const rowH = Math.min(0.85, (BOTTOM - TOP - 0.8) / s.rows.length);
      s.rows.forEach((row, i) => {
        const y = TOP + 0.75 + i * rowH;
        text(ctx, slide, row.label, { x: M, y, w: labelW - 0.2, h: rowH - 0.15, size: 10.5, bold: true, color: t.primary, valign: "middle" });
        text(ctx, slide, row.today, { x: todayX, y, w: panelX - todayX - 0.4, h: rowH - 0.15, size: 10.5, color: MUTED, valign: "middle" });
        text(ctx, slide, row.proposed, { x: panelX + 0.3, y, w: panelW - 0.6, h: rowH - 0.15, size: 10.5, bold: true, color: "FFFFFF", valign: "middle" });
        if (i < s.rows.length - 1) {
          line(ctx, slide, M, y + rowH - 0.07, panelX - M - 0.3);
          line(ctx, slide, panelX + 0.3, y + rowH - 0.07, panelW - 0.6, mix(t.dark, "FFFFFF", 0.25));
        }
      });
      break;
    }
    case "photo": {
      if (s.photo) await photo(ctx, slide, s.photo, { x: M, y: TOP, w: 4.6, h: 4.75 });
      const x = s.photo ? M + 5.0 : M;
      const w = s.photo ? CW - 5.0 : CW;
      // about 12 characters an inch at 12pt, 0.22in a line
      const textH = Math.ceil(s.text.length / (w * 12)) * 0.22 + 0.1;
      text(ctx, slide, s.text, { x, y: TOP, w, h: textH, size: 12, color: INK, spacing: 1.2 });
      let y = TOP + textH + 0.25;
      if (s.bullets?.length) {
        text(ctx, slide, s.bullets.map((b) => ({ text: b, options: { bullet: { indent: 14 }, breakLine: true } })), { x, y, w, h: 1.7, size: 11, color: MUTED, spacing: 1.25 });
        y += 1.85;
      }
      if (s.callout) callout(ctx, slide, t, { x, y, w, h: Math.min(1.1, BOTTOM - y) }, s.callout.label, s.callout.text);
      break;
    }
    case "stats": {
      const areaW = s.photo ? 7.6 : CW;
      const colW = areaW / s.stats.length;
      s.stats.forEach((st, i) => {
        const x = M + i * colW;
        line(ctx, slide, x, TOP, colW - 0.35, t.primary, 1.5);
        text(ctx, slide, st.value, { x, y: TOP + 0.2, w: colW - 0.3, h: 0.65, size: 28, bold: true, color: t.primary, face: "head" });
        text(ctx, slide, st.label, { x, y: TOP + 0.9, w: colW - 0.35, h: 0.5, size: 11, bold: true });
        if (st.sub) text(ctx, slide, st.sub, { x, y: TOP + 1.4, w: colW - 0.35, h: 0.45, size: 9.5, color: MUTED });
      });
      if (s.text) text(ctx, slide, s.text, { x: M, y: TOP + 2.25, w: areaW - 0.3, h: 2.6, size: 12, spacing: 1.25 });
      if (s.photo) await photo(ctx, slide, s.photo, { x: 8.55, y: TOP, w: W - M - 8.55, h: 4.75 });
      break;
    }
    case "chart": {
      const side = Boolean(s.photo || s.bullets?.length);
      const chartW = side ? 7.4 : CW;
      text(ctx, slide, s.chartTitle, { x: M, y: TOP, w: chartW, h: 0.3, size: 10, bold: true, color: MUTED });
      const data = [{ name: s.chartTitle, labels: s.data.map((d) => d.label), values: s.data.map((d) => d.value) }];
      const common = { x: mx(ctx, M, chartW), y: TOP + 0.35, w: chartW, h: 4.3, showValue: true, dataLabelFontSize: 10, dataLabelFontBold: true, dataLabelColor: INK, catAxisLabelFontFace: ctx.fonts.body, dataLabelFontFace: ctx.fonts.body };
      // a horizontal bar chart draws its first category at the bottom
      const bars = [{ ...data[0], labels: [...data[0].labels].reverse(), values: [...data[0].values].reverse() }];
      if (s.chartType === "bar")
        slide.addChart(ctx.pres.ChartType.bar, bars, {
          ...common,
          barDir: "bar",
          chartColors: [t.primary],
          catAxisLabelColor: MUTED,
          catAxisLabelFontSize: 10,
          catAxisLineShow: false,
          valAxisHidden: true,
          valGridLine: { style: "none" },
          dataLabelPosition: "outEnd",
          barGapWidthPct: 45,
        });
      else
        slide.addChart(ctx.pres.ChartType.doughnut, data, {
          ...common,
          holeSize: 55,
          chartColors: s.data.map((_, i) => mix(i % 2 ? t.accent : t.primary, "FFFFFF", Math.floor(i / 2) * 0.28)),
          showLegend: true,
          legendPos: "r",
          legendFontSize: 10,
          legendFontFace: ctx.fonts.body,
          dataLabelColor: "FFFFFF",
        });
      text(ctx, slide, s.takeaway, { x: M, y: 6.1, w: chartW, h: 0.55, size: 11.5, bold: true, color: t.primary });
      if (side) {
        const x = 8.4;
        const w = W - M - x;
        let y = TOP;
        if (s.photo) {
          await photo(ctx, slide, s.photo, { x, y, w, h: 2.4 });
          y += 2.75;
        }
        if (s.bullets?.length)
          text(ctx, slide, s.bullets.map((b) => ({ text: b, options: { bullet: { indent: 14 }, breakLine: true } })), { x, y, w, h: BOTTOM - y, size: 10.5, color: MUTED, spacing: 1.25 });
      }
      break;
    }
    case "steps": {
      const n = s.steps.length;
      const colW = CW / n;
      line(ctx, slide, M, TOP + 0.45, CW - 0.3, RULE, 1.25);
      s.steps.forEach((st, i) => {
        const x = M + i * colW;
        const last = i === n - 1;
        slide.addShape(ctx.pres.ShapeType.ellipse, { x: mx(ctx, x, 0.5), y: TOP + 0.2, w: 0.5, h: 0.5, fill: { color: last ? t.accent : t.primary }, line: { color: "FFFFFF", width: 3 } });
        text(ctx, slide, String(i + 1), { x, y: TOP + 0.2, w: 0.5, h: 0.5, size: 12, bold: true, color: "FFFFFF", align: "center", valign: "middle", face: "head" });
        text(ctx, slide, st.heading, { x, y: TOP + 0.95, w: colW - 0.35, h: 0.32, size: 12.5, bold: true, face: "head" });
        text(ctx, slide, st.text, { x, y: TOP + 1.32, w: colW - 0.35, h: 0.9, size: 10, color: MUTED });
      });
      if (s.callout || s.photo) {
        const y = 4.4;
        const h = 2.1;
        let x = M;
        if (s.photo) {
          await photo(ctx, slide, s.photo, { x, y, w: 3.6, h });
          x += 3.9;
        }
        if (s.callout) {
          const w = W - M - x;
          rect(ctx, slide, { x, y, w, h }, t.dark);
          text(ctx, slide, s.callout.label, { x: x + 0.35, y: y + 0.3, w: w - 0.7, h: 0.3, size: 10, bold: true, color: light(t.accent) });
          text(ctx, slide, s.callout.text, { x: x + 0.35, y: y + 0.7, w: w - 0.7, h: h - 0.9, size: 14, italic: true, color: "FFFFFF", face: "serif", spacing: 1.2 });
        }
      }
      break;
    }
    case "checklist": {
      const b = { x: M, y: TOP, w: 4.4, h: BOTTOM - TOP };
      rect(ctx, slide, b, t.dark);
      text(ctx, slide, s.panel.intro, { x: b.x + 0.35, y: b.y + 0.35, w: b.w - 0.7, h: 0.9, size: 13, italic: true, color: "FFFFFF", face: "serif" });
      const rowH = Math.min(0.6, (b.h - 1.6) / s.panel.items.length);
      s.panel.items.forEach((item, i) => {
        const y = b.y + 1.45 + i * rowH;
        text(ctx, slide, item, { x: b.x + 0.35, y, w: b.w - 0.7, h: rowH - 0.1, size: 12.5, bold: true, color: "FFFFFF", valign: "middle" });
        if (i < s.panel.items.length - 1) line(ctx, slide, b.x + 0.35, y + rowH - 0.05, b.w - 0.7, mix(t.dark, "FFFFFF", 0.25));
      });
      const x = M + 4.9;
      const w = CW - 4.9;
      const rowH2 = (BOTTOM - TOP) / s.items.length;
      for (const [i, item] of s.items.entries()) {
        const y = TOP + i * rowH2;
        await numbered(ctx, slide, t, i + 1, { x, y: y + 0.1, w, h: rowH2 - 0.25 }, item.heading, item.text);
        if (i < s.items.length - 1) line(ctx, slide, x, y + rowH2 - 0.08, w);
      }
      break;
    }
  }
  await footer(ctx, slide, t, s.source);
}

/** The AP Plus introduction in front of a client's part. */
async function introduction(ctx: Ctx) {
  await whoWeAre(ctx);
  await numbers(ctx);
  await process(ctx);
  await proof(ctx);
  await governance(ctx);
}

function presentation(language: DeckLanguage, title: string) {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.rtlMode = language === "ar";
  pres.title = title;
  pres.company = "Authorized Policy Insurance Brokers (APPLUS)";
  return pres;
}

const FONTS = {
  en: { head: "Plus Jakarta Sans", body: "IBM Plex Sans", serif: "IBM Plex Serif" },
  ar: { head: "IBM Plex Sans Arabic", body: "IBM Plex Sans Arabic", serif: "IBM Plex Sans Arabic" },
};

const write = async (pres: pptxgen) => (await pres.write({ outputType: "nodebuffer" })) as Buffer;

/** Drops photo ids find_photos never returned. A photo that cannot be downloaded gets a placeholder instead. */
function knownPhotos(outline: Outline, photos: Map<string, PhotoRef>): Outline {
  const keep = (id?: string) => (id && photos.has(id) ? id : undefined);
  return {
    ...outline,
    coverPhoto: keep(outline.coverPhoto),
    closingPhoto: keep(outline.closingPhoto),
    slides: outline.slides.map((s) => ("photo" in s ? { ...s, photo: keep(s.photo) } : s) as Slide),
  };
}

/** Renders a client deck: cover, the AP Plus introduction, the client part and the closing slide, in the client's colors. */
export async function renderDeck(input: DeckInput): Promise<Buffer> {
  const { language } = input;
  const outline = knownPhotos(input.outline, input.photos);
  const copy = COPY[language];
  const ctx: Ctx = {
    pres: presentation(language, `${outline.title} - ${outline.clientName}`),
    rtl: language === "ar",
    copy,
    base: input,
    outline,
    photos: input.photos,
    footerText: `${outline.clientName}  |  ${outline.title}  |  ${copy.confidential}`,
    client: themeFrom(outline.colors.primary, outline.colors.accent),
    clientLogo: outline.clientLogoUrl && input.website ? await clientLogo(outline.clientLogoUrl, input.website).catch(() => undefined) : undefined,
    fonts: FONTS[language],
    page: 0,
  };
  await cover(ctx);
  await introduction(ctx);
  for (const s of outline.slides) await clientSlide(ctx, s);
  await closing(ctx);
  return write(ctx.pres);
}

/** The ready-made AP Plus Company Profile: the AP Plus story alone, in the AP Plus colors. Needs no Claude call. */
export async function renderProfile(base: DeckBase): Promise<Buffer> {
  const copy = COPY[base.language];
  const ctx: Ctx = {
    pres: presentation(base.language, copy.profile.kicker),
    rtl: base.language === "ar",
    copy,
    base,
    photos: new Map(),
    footerText: copy.profile.footer,
    client: AP_THEME,
    fonts: FONTS[base.language],
    page: 0,
  };
  await cover(ctx);
  for (const slide of [question, whoWeAre, numbers, values, process, valueSlide, desks, products, programs, market, proof, governance, team]) await slide(ctx);
  await closing(ctx);
  return write(ctx.pres);
}
