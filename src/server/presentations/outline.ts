import * as z from "zod/v4";

/** Lucide icons the deck may use, by their file name in lucide-static. */
export const ICONS = [
  "shield", "shield-check", "heart-pulse", "stethoscope", "hospital", "car", "truck", "ship", "plane", "train-front",
  "anchor", "fuel", "building-2", "factory", "warehouse", "hard-hat", "construction", "flame", "droplets", "zap",
  "users", "user-check", "briefcase", "landmark", "scale", "gavel", "file-text", "file-check", "clipboard-check",
  "calculator", "banknote", "coins", "percent", "chart-line", "trending-up", "trending-down", "piggy-bank", "hotel",
  "shopping-cart", "store", "utensils", "package", "boxes", "globe", "map-pin", "server", "lock", "cpu", "leaf", "sun",
  "wind", "umbrella", "handshake", "heart-handshake", "eye", "award", "badge-check", "target", "lightbulb", "clock",
  "calendar", "phone", "mail", "headset", "search", "scan-search", "settings", "wrench", "graduation-cap",
  "triangle-alert", "circle-check", "layers", "network",
] as const;

const text = (max: number) => z.string().trim().min(1).max(max);
const icon = z.enum(ICONS);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "a hex color such as #0047BA");
/** A photo id returned by find_photos. */
const photo = z.string().min(1).describe("An id from find_photos");

const common = {
  kicker: text(40).describe("Short label above the title, e.g. 'What we found'"),
  title: text(110).describe("The slide's message as one sentence"),
  source: text(160).optional().describe("Footnote naming the source of any figure on the slide"),
};

const summary = z.object({
  type: z.literal("summary"),
  ...common,
  columns: z
    .array(z.object({ heading: text(40), numbered: z.boolean(), items: z.array(text(140)).min(1).max(4) }))
    .min(2)
    .max(3),
  callout: z.object({ label: text(30), text: text(220) }).optional(),
});

const cards = z.object({
  type: z.literal("cards"),
  ...common,
  lead: text(200).optional(),
  cards: z.array(z.object({ icon, heading: text(40), text: text(110) })).min(2).max(8),
  panel: z
    .object({ heading: text(40), items: z.array(text(60)).min(1).max(7), stat: z.object({ value: text(12), label: text(60) }).optional() })
    .optional()
    .describe("A shaded side panel; at most 6 cards fit beside it"),
});

const table = z.object({
  type: z.literal("table"),
  ...common,
  columns: z.array(text(30)).min(2).max(4),
  rows: z.array(z.array(text(170)).min(2).max(4)).min(1).max(6).describe("Each row has one cell per column"),
  numbered: z.boolean(),
});

const comparison = z.object({
  type: z.literal("comparison"),
  ...common,
  todayLabel: text(20),
  proposedLabel: text(20),
  rows: z.array(z.object({ label: text(24), today: text(80), proposed: text(80) })).min(2).max(6),
});

const photoSlide = z.object({
  type: z.literal("photo"),
  ...common,
  photo: photo.optional().describe("An id from find_photos; without one the text spans the slide"),
  text: text(420),
  bullets: z.array(text(110)).max(4).optional(),
  callout: z.object({ label: text(30), text: text(200) }).optional(),
});

const stats = z.object({
  type: z.literal("stats"),
  ...common,
  stats: z.array(z.object({ value: text(14), label: text(50), sub: text(60).optional() })).min(2).max(4),
  text: text(360).optional(),
  photo: photo.optional(),
});

const chart = z.object({
  type: z.literal("chart"),
  ...common,
  chartType: z.enum(["bar", "doughnut"]),
  chartTitle: text(50),
  data: z.array(z.object({ label: text(30), value: z.number() })).min(2).max(8),
  takeaway: text(200),
  bullets: z.array(text(110)).max(4).optional(),
  photo: photo.optional(),
});

const steps = z.object({
  type: z.literal("steps"),
  ...common,
  steps: z.array(z.object({ heading: text(30), text: text(110) })).min(3).max(5),
  callout: z.object({ label: text(40), text: text(240) }).optional(),
  photo: photo.optional(),
});

const checklist = z.object({
  type: z.literal("checklist"),
  ...common,
  panel: z.object({ intro: text(120), items: z.array(text(40)).min(2).max(6) }),
  items: z.array(z.object({ heading: text(40), text: text(170) })).min(2).max(4),
});

export const slideSchema = z.discriminatedUnion("type", [summary, cards, table, comparison, photoSlide, stats, chart, steps, checklist]);

export const outlineSchema = z.object({
  title: text(60).describe("Deck title, e.g. 'Insurance Program Proposal'"),
  subtitle: text(160),
  clientName: text(80).describe("The client's name as it should appear on the slides"),
  colors: z.object({
    primary: hex.describe("The client's main brand color from its website"),
    accent: hex.describe("The client's secondary brand color, used for labels and highlights"),
  }),
  clientLogoUrl: z.string().url().optional().describe("The client's logo image (png, jpg or svg) on its own website"),
  coverPhoto: photo.optional().describe("An id from find_photos; leave out if no photo fits or photo search is unavailable"),
  closingPhoto: photo.optional(),
  closingLine: text(140).describe("One line under 'Thank you'"),
  slides: z.array(slideSchema).min(5).max(11),
});

export type Outline = z.infer<typeof outlineSchema>;
export type Slide = z.infer<typeof slideSchema>;
