import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  InsertVideo, videos,
  InsertClip, clips,
  InsertBrandTemplate, brandTemplates,
  InsertSocialMediaCredential, socialMediaCredentials,
  clipPublications,
  processingJobs,
  analytics
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Video queries
export async function createVideo(video: InsertVideo) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(videos).values(video);
  return result;
}

export async function getVideoById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(videos).where(eq(videos.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserVideos(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(videos)
    .where(eq(videos.userId, userId))
    .orderBy(desc(videos.createdAt));
}

export async function updateVideoTranscription(videoId: number, transcription: string, status: string) {
  const db = await getDb();
  if (!db) return;

  await db.update(videos)
    .set({ 
      transcription, 
      transcriptionStatus: status as any,
      updatedAt: new Date()
    })
    .where(eq(videos.id, videoId));
}

// Clip queries
export async function createClip(clip: InsertClip) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(clips).values(clip);
  return result;
}

export async function getClipById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(clips).where(eq(clips.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getVideoClips(videoId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(clips)
    .where(eq(clips.videoId, videoId))
    .orderBy(desc(clips.createdAt));
}

export async function getUserClips(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(clips)
    .where(eq(clips.userId, userId))
    .orderBy(desc(clips.createdAt));
}

export async function updateClipStatus(clipId: number, processingStatus?: string, publishStatus?: string) {
  const db = await getDb();
  if (!db) return;

  const updateData: any = { 
    updatedAt: new Date()
  };

  if (processingStatus) {
    updateData.processingStatus = processingStatus;
  }

  if (publishStatus) {
    updateData.publishStatus = publishStatus;
  }

  await db.update(clips)
    .set(updateData)
    .where(eq(clips.id, clipId));
}

// Brand Template queries
export async function createBrandTemplate(template: InsertBrandTemplate) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(brandTemplates).values(template);
  return result;
}

export async function getUserBrandTemplates(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(brandTemplates)
    .where(eq(brandTemplates.userId, userId))
    .orderBy(desc(brandTemplates.createdAt));
}

export async function getDefaultBrandTemplate(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(brandTemplates)
    .where(and(
      eq(brandTemplates.userId, userId),
      eq(brandTemplates.isDefault, true)
    ))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Social Media Credentials queries
export async function getSocialMediaCredentials(userId: number, platform: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(socialMediaCredentials)
    .where(and(
      eq(socialMediaCredentials.userId, userId),
      eq(socialMediaCredentials.platform, platform as any)
    ))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserSocialMediaCredentials(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(socialMediaCredentials)
    .where(eq(socialMediaCredentials.userId, userId));
}

export async function saveSocialMediaCredentials(creds: InsertSocialMediaCredential) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getSocialMediaCredentials(creds.userId!, creds.platform!);
  
  if (existing) {
    await db.update(socialMediaCredentials)
      .set({ ...creds, updatedAt: new Date() })
      .where(eq(socialMediaCredentials.id, existing.id));
  } else {
    await db.insert(socialMediaCredentials).values(creds);
  }
}

// Clip Publications queries
export async function createClipPublication(publication: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(clipPublications).values(publication);
  return result;
}

export async function getClipPublications(clipId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(clipPublications)
    .where(eq(clipPublications.clipId, clipId));
}

// Processing Jobs queries
export async function createProcessingJob(job: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(processingJobs).values(job);
  return result;
}

export async function updateProcessingJobStatus(jobId: number, status: string, progress?: number, errorMessage?: string) {
  const db = await getDb();
  if (!db) return;

  const updateData: any = { 
    status,
    updatedAt: new Date()
  };

  if (progress !== undefined) {
    updateData.progress = progress;
  }

  if (errorMessage) {
    updateData.errorMessage = errorMessage;
  }

  await db.update(processingJobs)
    .set(updateData)
    .where(eq(processingJobs.id, jobId));
}

// Analytics queries
export async function createAnalyticsRecord(record: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(analytics).values(record);
}

export async function getClipAnalytics(clipId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(analytics)
    .where(eq(analytics.clipId, clipId))
    .orderBy(desc(analytics.date));
}
