import {
  boolean,
  char,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

/** Better Auth-owned — physical names from ADR-001 / DATA-MODEL.md */
export const authUsers = pgTable("auth_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  ...timestamps,
});

export const authSessions = pgTable("auth_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  ...timestamps,
});

export const authAccounts = pgTable("auth_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  scope: text("scope"),
  idToken: text("id_token"),
  password: text("password"),
  ...timestamps,
});

export const authVerifications = pgTable("auth_verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...timestamps,
});

/** FizzRanked identity */
export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  handle: text("handle"),
  displayName: text("display_name").notNull(),
  avatarAssetId: uuid("avatar_asset_id"),
  status: text("status").notNull().default("ACTIVE"),
  ...timestamps,
});

export const operatorAccess = pgTable("operator_access", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  grantedByUserId: uuid("granted_by_user_id")
    .notNull()
    .references(() => authUsers.id),
  grantedAt: timestamp("granted_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  note: text("note"),
});

/** Media metadata — R2 bytes live outside Postgres */
export const assets = pgTable(
  "assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => authUsers.id),
    kind: text("kind").notNull(),
    status: text("status").notNull().default("UPLOADING"),
    storageProvider: text("storage_provider").notNull().default("R2"),
    bucket: text("bucket").notNull(),
    objectKey: text("object_key").notNull(),
    originalFilename: text("original_filename"),
    contentType: text("content_type").notNull(),
    byteSize: integer("byte_size"),
    sha256: char("sha256", { length: 64 }),
    durationMs: integer("duration_ms"),
    technicalMetadataJsonb: jsonb("technical_metadata_jsonb").notNull().default({}),
    derivedFromAssetId: uuid("derived_from_asset_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    readyAt: timestamp("ready_at", { withTimezone: true }),
    retiredAt: timestamp("retired_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("assets_bucket_object_key_uidx").on(t.bucket, t.objectKey)],
);

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    emailNormalized: text("email_normalized").notNull(),
    status: text("status").notNull().default("SUBSCRIBED"),
    source: text("source").notNull().default("web-home"),
    referrer: text("referrer"),
    userAgent: text("user_agent"),
    ipHash: char("ip_hash", { length: 64 }),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
    welcomeSentAt: timestamp("welcome_sent_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("newsletter_subscribers_email_normalized_uidx").on(t.emailNormalized)],
);

export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;
export type NewNewsletterSubscriber = typeof newsletterSubscribers.$inferInsert;

/** Web level host — public nickname runs per level code (not ranked play identity). */
export const levelLeaderboardRuns = pgTable(
  "level_leaderboard_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    levelCode: text("level_code").notNull(),
    username: text("username").notNull(),
    points: integer("points").notNull(),
    accuracyPct: real("accuracy_pct"),
    /** Clear finish vs burn-out fail (HUD strike cap / zero-score end). */
    runPassed: boolean("run_passed").notNull().default(true),
    /** Composition-time ms reached when the run ended (fail may be earlier). */
    runDurationMs: integer("run_duration_ms"),
    missCount: integer("miss_count").notNull().default(0),
    playedAt: timestamp("played_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("level_leaderboard_runs_level_code_idx").on(t.levelCode)],
);

export type LevelLeaderboardRun = typeof levelLeaderboardRuns.$inferSelect;
export type NewLevelLeaderboardRun = typeof levelLeaderboardRuns.$inferInsert;

export const authSchema = {
  user: authUsers,
  session: authSessions,
  account: authAccounts,
  verification: authVerifications,
};
