import { type AnyPgColumn, boolean, date, integer, jsonb, numeric, pgEnum, pgTable, serial, text, timestamp, unique, varchar } from "drizzle-orm/pg-core";

const uuid = () => text().$defaultFn(() => crypto.randomUUID());

export const userRoleEnum = pgEnum("user_role", ["admin", "manager", "salesman"]);
export const leadStatusEnum = pgEnum("lead_status", ["Secured", "Pending", "Lost"]);
export const rfqTypeEnum = pgEnum("rfq_type", ["New", "Renewal"]);
export const cobTypeEnum = pgEnum("cob_type", ["General", "Medical", "Motor"]);
export const employmentStatusEnum = pgEnum("employment_status", ["Active", "Resigned", "Transferred"]);
export const presentationStatusEnum = pgEnum("presentation_status", ["generating", "failed", "review", "approved"]);
export const deckLanguageEnum = pgEnum("deck_language", ["en", "ar"]);
export const prospectStatusEnum = pgEnum("prospect_status", ["prospect", "converted", "inactive"]);

export const user = pgTable("user", {
  id: uuid().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: userRoleEnum().notNull().default("salesman"),
  banned: boolean().default(false),
  banReason: text(),
  banExpires: timestamp(),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp().notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: uuid().primaryKey(),
  expiresAt: timestamp().notNull(),
  token: text().notNull().unique(),
  ipAddress: text(),
  userAgent: text(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: text(),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp().notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: uuid().primaryKey(),
  accountId: text().notNull(),
  providerId: text().notNull(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  accessTokenExpiresAt: timestamp(),
  refreshTokenExpiresAt: timestamp(),
  scope: text(),
  password: text(),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp().notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: uuid().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp().notNull(),
  createdAt: timestamp(),
  updatedAt: timestamp(),
});

export const producer = pgTable("producer", {
  id: serial().primaryKey(),
  code: varchar({ length: 10 }).notNull().unique(),
  name: text().notNull(),
  email: text(),
  employmentStatus: employmentStatusEnum().notNull().default("Active"),
  region: text().notNull().default("Jeddah"),
  title: text(),
  joinDate: date(),
  /** Last working day of a salesman who resigned or transferred: their target counts up to it. */
  leavingDate: date(),
  userId: text().references(() => user.id),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp().notNull().defaultNow(),
});

/** A salesman's annual target for one calendar year. */
export const producerTarget = pgTable(
  "producer_target",
  {
    id: serial().primaryKey(),
    producerId: integer().notNull().references(() => producer.id, { onDelete: "cascade" }),
    year: integer().notNull(),
    annualTarget: numeric({ precision: 15, scale: 2 }).notNull().default("0"),
  },
  (t) => [unique().on(t.producerId, t.year)],
);

export const insuranceCompany = pgTable("insurance_company", {
  id: serial().primaryKey(),
  name: text().notNull().unique(),
  createdAt: timestamp().notNull().defaultNow(),
});

export const lead = pgTable("lead", {
  id: serial().primaryKey(),
  producerId: integer().notNull().references(() => producer.id),
  prospectName: text().notNull(),
  startWorkingDate: date().notNull(),
  /** Policy start or renewal date: the month and year the lead's production counts in. */
  policyDate: date().notNull(),
  /** The earlier deal this lead renews or wins back. */
  renewalOfId: integer().references((): AnyPgColumn => lead.id, { onDelete: "set null" }),
  rfqType: rfqTypeEnum().notNull(),
  cob: cobTypeEnum().notNull(),
  bor: boolean().notNull().default(false),
  quoted: boolean().notNull().default(false),
  status: leadStatusEnum().notNull().default("Pending"),
  estimatedPremium: numeric({ precision: 15, scale: 2 }).notNull().default("0"),
  commission: numeric({ precision: 15, scale: 2 }),
  prospectClientId: integer().references(() => prospectClient.id),
  currentInsurerId: integer().references(() => insuranceCompany.id),
  city: text().notNull().default("Jeddah"),
  borTimestamp: date(),
  quoteTimestamp: date(),
  comments: text(),
  /** When the lead was marked Secured; null for leads secured before this was recorded. */
  securedAt: timestamp(),
  /** When the owning salesman saw the celebration for this win. */
  celebratedAt: timestamp(),
  /** An admin's exception: a tailored presentation even though the lead is below the thresholds. */
  presentationAllowed: boolean().notNull().default(false),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp().notNull().defaultNow(),
});

/** A colleague's congratulations on a secured lead. */
export const winKudos = pgTable(
  "win_kudos",
  {
    id: serial().primaryKey(),
    leadId: integer().notNull().references(() => lead.id, { onDelete: "cascade" }),
    userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
    message: text(),
    seenAt: timestamp(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [unique().on(t.leadId, t.userId)],
);

export const prospectClient = pgTable("prospect_client", {
  id: serial().primaryKey(),
  producerId: integer().notNull().references(() => producer.id),
  clientName: text().notNull(),
  premiums: numeric({ precision: 15, scale: 2 }),
  month: text(),
  currentInsurerId: integer().references(() => insuranceCompany.id),
  lob: cobTypeEnum(),
  status: prospectStatusEnum().notNull().default("prospect"),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp().notNull().defaultNow(),
});

/** A client deck generated by Claude from a lead; a salesman downloads it once an approver has approved it. */
export const presentation = pgTable(
  "presentation",
  {
    id: serial().primaryKey(),
    leadId: integer().notNull().references(() => lead.id, { onDelete: "cascade" }),
    language: deckLanguageEnum().notNull(),
    status: presentationStatusEnum().notNull().default("generating"),
    /** The salesman's answers: website, industry, locations, current cover, needs and notes. */
    brief: jsonb().notNull(),
    error: text(),
    /** An approver uploaded an improved version, which replaces the draft. */
    improved: boolean().notNull().default(false),
    inputTokens: integer(),
    outputTokens: integer(),
    requestedBy: text().references(() => user.id, { onDelete: "set null" }),
    reviewedBy: text().references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow(),
  },
  (t) => [unique().on(t.leadId, t.language)],
);

/** System settings that admins change in the app, one row per key. */
export const appSetting = pgTable("app_setting", {
  key: text().primaryKey(),
  value: jsonb().notNull(),
  updatedAt: timestamp().notNull().defaultNow(),
});
