import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, decimal, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extended with additional fields for Dark Clips Platform.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "editor", "viewer"]).default("user").notNull(),
  plan: mysqlEnum("plan", ["free", "starter", "pro", "enterprise", "unlimited"]).default("unlimited").notNull(),
  monthlyMinutesUsed: int("monthlyMinutesUsed").default(0).notNull(),
  monthlyMinutesLimit: int("monthlyMinutesLimit").default(999999).notNull(), // Unlimited
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

/**
 * Videos table - stores original uploaded videos
 */
export const videos = mysqlTable("videos", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  sourceUrl: varchar("sourceUrl", { length: 2048 }), // YouTube, Google Drive, Zoom link
  s3Key: varchar("s3Key", { length: 512 }).notNull(), // Path in S3
  s3Url: varchar("s3Url", { length: 2048 }).notNull(),
  duration: int("duration"), // Duration in seconds
  transcription: text("transcription"), // Full transcription text
  transcriptionStatus: mysqlEnum("transcriptionStatus", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  processingStatus: mysqlEnum("processingStatus", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Clips table - stores generated short clips
 */
export const clips = mysqlTable("clips", {
  id: int("id").autoincrement().primaryKey(),
  videoId: int("videoId").notNull(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  startTime: int("startTime").notNull(), // Start time in seconds
  duration: int("duration").notNull(), // Duration in seconds (30-90)
  format: mysqlEnum("format", ["vertical", "square", "horizontal"]).default("vertical").notNull(),
  s3Key: varchar("s3Key", { length: 512 }), // Path to processed clip in S3
  s3Url: varchar("s3Url", { length: 2048 }),
  thumbnailUrl: varchar("thumbnailUrl", { length: 2048 }),
  subtitlesUrl: varchar("subtitlesUrl", { length: 2048 }), // .srt file URL
  processingStatus: mysqlEnum("processingStatus", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  publishStatus: mysqlEnum("publishStatus", ["draft", "scheduled", "published", "failed"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Clip Publications table - tracks where clips are published
 */
export const clipPublications = mysqlTable("clipPublications", {
  id: int("id").autoincrement().primaryKey(),
  clipId: int("clipId").notNull(),
  platform: mysqlEnum("platform", ["youtube", "tiktok", "instagram"]).notNull(),
  platformVideoId: varchar("platformVideoId", { length: 255 }),
  scheduledAt: timestamp("scheduledAt"),
  publishedAt: timestamp("publishedAt"),
  status: mysqlEnum("status", ["scheduled", "published", "failed"]).default("scheduled").notNull(),
  views: int("views").default(0),
  likes: int("likes").default(0),
  shares: int("shares").default(0),
  comments: int("comments").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Brand Templates table - stores user's brand customization
 */
export const brandTemplates = mysqlTable("brandTemplates", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  primaryColor: varchar("primaryColor", { length: 7 }).default("#000000"), // Hex color
  secondaryColor: varchar("secondaryColor", { length: 7 }).default("#FFFFFF"),
  fontFamily: varchar("fontFamily", { length: 100 }).default("Arial"),
  logoUrl: varchar("logoUrl", { length: 2048 }),
  introVideoUrl: varchar("introVideoUrl", { length: 2048 }),
  outroVideoUrl: varchar("outroVideoUrl", { length: 2048 }),
  isDefault: boolean("isDefault").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Social Media Credentials table - stores encrypted OAuth tokens
 */
export const socialMediaCredentials = mysqlTable("socialMediaCredentials", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  platform: mysqlEnum("platform", ["youtube", "tiktok", "instagram"]).notNull(),
  accessToken: text("accessToken").notNull(), // Should be encrypted
  refreshToken: text("refreshToken"),
  expiresAt: timestamp("expiresAt"),
  channelId: varchar("channelId", { length: 255 }),
  channelName: varchar("channelName", { length: 255 }),
  isConnected: boolean("isConnected").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Processing Jobs table - tracks async processing tasks
 */
export const processingJobs = mysqlTable("processingJobs", {
  id: int("id").autoincrement().primaryKey(),
  videoId: int("videoId"),
  clipId: int("clipId"),
  jobType: mysqlEnum("jobType", ["transcription", "cutting", "subtitles", "narration", "publishing", "reframe", "branding"]).notNull(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  progress: int("progress").default(0), // 0-100
  errorMessage: text("errorMessage"),
  metadata: json("metadata"), // Store additional job data
  retries: int("retries").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Analytics table - stores engagement metrics
 */
export const analytics = mysqlTable("analytics", {
  id: int("id").autoincrement().primaryKey(),
  clipId: int("clipId").notNull(),
  platform: mysqlEnum("platform", ["youtube", "tiktok", "instagram"]).notNull(),
  date: timestamp("date").notNull(),
  views: int("views").default(0),
  likes: int("likes").default(0),
  shares: int("shares").default(0),
  comments: int("comments").default(0),
  watchTime: int("watchTime").default(0), // in seconds
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// Type exports
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export type Video = typeof videos.$inferSelect;
export type InsertVideo = typeof videos.$inferInsert;

export type Clip = typeof clips.$inferSelect;
export type InsertClip = typeof clips.$inferInsert;

export type ClipPublication = typeof clipPublications.$inferSelect;
export type InsertClipPublication = typeof clipPublications.$inferInsert;

export type BrandTemplate = typeof brandTemplates.$inferSelect;
export type InsertBrandTemplate = typeof brandTemplates.$inferInsert;

export type SocialMediaCredential = typeof socialMediaCredentials.$inferSelect;
export type InsertSocialMediaCredential = typeof socialMediaCredentials.$inferInsert;

export type ProcessingJob = typeof processingJobs.$inferSelect;
export type InsertProcessingJob = typeof processingJobs.$inferInsert;

export type Analytics = typeof analytics.$inferSelect;
export type InsertAnalytics = typeof analytics.$inferInsert;
