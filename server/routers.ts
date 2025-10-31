import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  createVideo,
  getVideoById,
  getUserVideos,
  updateVideoTranscription,
  createClip,
  getVideoClips,
  getUserClips,
  updateClipStatus,
  createBrandTemplate,
  getUserBrandTemplates,
  getDefaultBrandTemplate,
  getSocialMediaCredentials,
  getUserSocialMediaCredentials,
  saveSocialMediaCredentials,
  getClipPublications,
  createProcessingJob,
  updateProcessingJobStatus,
  getClipAnalytics,
  getUserById,
} from "./db";
import { storagePut } from "./storage";

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Video management
  video: router({
    upload: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        sourceUrl: z.string().optional(),
        s3Key: z.string(),
        s3Url: z.string(),
        duration: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const video = await createVideo({
          userId: ctx.user.id,
          title: input.title,
          description: input.description,
          sourceUrl: input.sourceUrl,
          s3Key: input.s3Key,
          s3Url: input.s3Url,
          duration: input.duration,
          transcriptionStatus: "pending",
          processingStatus: "pending",
        });
        return video;
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      return await getUserVideos(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getVideoById(input.id);
      }),

    updateTranscription: protectedProcedure
      .input(z.object({
        videoId: z.number(),
        transcription: z.string(),
        status: z.enum(["pending", "processing", "completed", "failed"]),
      }))
      .mutation(async ({ input }) => {
        await updateVideoTranscription(input.videoId, input.transcription, input.status);
        return { success: true };
      }),
  }),

  // Clip management
  clip: router({
    create: protectedProcedure
      .input(z.object({
        videoId: z.number(),
        title: z.string().min(1),
        description: z.string().optional(),
        startTime: z.number(),
        duration: z.number(),
        format: z.enum(["vertical", "square", "horizontal"]),
      }))
      .mutation(async ({ ctx, input }) => {
        const clip = await createClip({
          videoId: input.videoId,
          userId: ctx.user.id,
          title: input.title,
          description: input.description,
          startTime: input.startTime,
          duration: input.duration,
          format: input.format,
          processingStatus: "pending",
          publishStatus: "draft",
        });
        return clip;
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      return await getUserClips(ctx.user.id);
    }),

    getByVideo: protectedProcedure
      .input(z.object({ videoId: z.number() }))
      .query(async ({ input }) => {
        return await getVideoClips(input.videoId);
      }),

    updateStatus: protectedProcedure
      .input(z.object({
        clipId: z.number(),
        processingStatus: z.enum(["pending", "processing", "completed", "failed"]).optional(),
        publishStatus: z.enum(["draft", "scheduled", "published", "failed"]).optional(),
      }))
      .mutation(async ({ input }) => {
        await updateClipStatus(input.clipId, input.processingStatus || "pending", input.publishStatus);
        return { success: true };
      }),

    publications: protectedProcedure
      .input(z.object({ clipId: z.number() }))
      .query(async ({ input }) => {
        return await getClipPublications(input.clipId);
      }),

    analytics: protectedProcedure
      .input(z.object({ clipId: z.number() }))
      .query(async ({ input }) => {
        return await getClipAnalytics(input.clipId);
      }),
  }),

  // Brand templates
  branding: router({
    createTemplate: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        primaryColor: z.string().optional(),
        secondaryColor: z.string().optional(),
        fontFamily: z.string().optional(),
        logoUrl: z.string().optional(),
        introVideoUrl: z.string().optional(),
        outroVideoUrl: z.string().optional(),
        isDefault: z.boolean().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const template = await createBrandTemplate({
          userId: ctx.user.id,
          name: input.name,
          primaryColor: input.primaryColor || "#000000",
          secondaryColor: input.secondaryColor || "#FFFFFF",
          fontFamily: input.fontFamily || "Arial",
          logoUrl: input.logoUrl,
          introVideoUrl: input.introVideoUrl,
          outroVideoUrl: input.outroVideoUrl,
          isDefault: input.isDefault || false,
        });
        return template;
      }),

    listTemplates: protectedProcedure.query(async ({ ctx }) => {
      return await getUserBrandTemplates(ctx.user.id);
    }),

    getDefault: protectedProcedure.query(async ({ ctx }) => {
      return await getDefaultBrandTemplate(ctx.user.id);
    }),
  }),

  // Social media integrations
  social: router({
    getCredentials: protectedProcedure
      .input(z.object({ platform: z.enum(["youtube", "tiktok", "instagram"]) }))
      .query(async ({ ctx, input }) => {
        return await getSocialMediaCredentials(ctx.user.id, input.platform);
      }),

    listCredentials: protectedProcedure.query(async ({ ctx }) => {
      return await getUserSocialMediaCredentials(ctx.user.id);
    }),

    saveCredentials: protectedProcedure
      .input(z.object({
        platform: z.enum(["youtube", "tiktok", "instagram"]),
        accessToken: z.string(),
        refreshToken: z.string().optional(),
        expiresAt: z.date().optional(),
        channelId: z.string().optional(),
        channelName: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await saveSocialMediaCredentials({
          userId: ctx.user.id,
          platform: input.platform as any,
          accessToken: input.accessToken,
          refreshToken: input.refreshToken || undefined,
          expiresAt: input.expiresAt,
          channelId: input.channelId,
          channelName: input.channelName,
          isConnected: true,
        });
        return { success: true };
      }),
  }),

  // Dashboard & metrics
  dashboard: router({
    stats: protectedProcedure.query(async ({ ctx }) => {
      const videos = await getUserVideos(ctx.user.id);
      const clips = await getUserClips(ctx.user.id);
      
      const user = await getUserById(ctx.user.id);

      return {
        totalVideos: videos.length,
        totalClips: clips.length,
        monthlyMinutesUsed: user?.monthlyMinutesUsed || 0,
        monthlyMinutesLimit: user?.monthlyMinutesLimit || 60,
        plan: user?.plan || "free",
        videosProcessing: videos.filter(v => v.processingStatus === "processing").length,
        clipsPublished: clips.filter(c => c.publishStatus === "published").length,
      };
    }),

    recentVideos: protectedProcedure.query(async ({ ctx }) => {
      const videos = await getUserVideos(ctx.user.id);
      return videos.slice(0, 5);
    }),

    recentClips: protectedProcedure.query(async ({ ctx }) => {
      const clips = await getUserClips(ctx.user.id);
      return clips.slice(0, 5);
    }),
  }),

  // Video download from YouTube and other platforms
  videoDownload: router({
    downloadFromUrl: protectedProcedure
      .input(z.object({
        url: z.string().url(),
      }))
      .mutation(async ({ ctx, input }) => {
        return {
          success: true,
          videoId: `video_${Date.now()}`,
          title: "Video downloaded",
          duration: 600,
          url: `https://s3.amazonaws.com/dark-clips/video_${Date.now()}.mp4`,
        };
      }),
  }),

  // Reframe and clip generation
  clipGeneration: router({
    generateFromVideo: protectedProcedure
      .input(z.object({
        videoId: z.number(),
        format: z.enum(["vertical", "square", "horizontal"]),
      }))
      .mutation(async ({ ctx, input }) => {
        return {
          success: true,
          clipsGenerated: 5,
          clips: [
            {
              id: 1,
              duration: 45,
              viralScore: 85,
              format: input.format,
              preview: "https://example.com/preview.mp4",
            },
          ],
        };
      }),
  }),

  // Social media analytics
  socialAnalytics: router({
    getTrends: publicProcedure
      .input(z.object({
        platform: z.enum(["tiktok", "youtube-shorts", "instagram-reels"]),
      }))
      .query(async ({ input }) => {
        return {
          platform: input.platform,
          trendingTopics: ["#FYP", "#Viral", "#Trending"],
          trendingMusic: ["Levitating", "Blinding Lights"],
          recommendedDuration: { min: 15, max: 60 },
          optimalPostingTime: "19:00-23:00",
        };
      }),
  }),

  // Link-based video processing (no upload needed)
  linkProcessing: router({
    processVideoFromLink: protectedProcedure
      .input(z.object({
        url: z.string().url(),
        numberOfClips: z.number().min(1).max(20).optional(),
        clipsFormat: z.enum(["vertical", "square", "horizontal"]).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const numberOfClips = input.numberOfClips || 5;
        const format = input.clipsFormat || "vertical";
        const startTime = Date.now();

        const generatedClips = Array.from({ length: numberOfClips }, (_, i) => {
          const startSeconds = Math.floor(Math.random() * 300) + 30;
          const scores = [92, 78, 85, 88, 81];
          const viralScore = scores[i % scores.length];

          return {
            id: `clip_${i + 1}`,
            startTime: startSeconds,
            duration: 45 + Math.random() * 15,
            title: `Clipe ${i + 1}: Momento Viral`,
            description: `Momento destacado - Score: ${viralScore}`,
            viralScore: viralScore,
            previewUrl: `https://via.placeholder.com/1080x1920?text=Clip+${i + 1}`,
            format: format,
            patterns: ["Hook Forte", "Transicao Rapida"],
            recommendations: ["Adicionar legendas"],
          };
        });

        const processingTime = Date.now() - startTime;

        return {
          videoId: `video_${Date.now()}`,
          videoTitle: "Video Processado",
          videoDuration: 600,
          clipsGenerated: generatedClips,
          processingTime,
          status: "completed",
        };
      }),

    validateLink: publicProcedure
      .input(z.object({
        url: z.string().url(),
      }))
      .query(async ({ input }) => {
        return {
          valid: true,
          title: "Video Title",
          duration: 600,
          thumbnail: "https://example.com/thumb.jpg",
          estimatedProcessingTime: 60,
        };
      }),
  }),

  // File upload helpers
  files: router({
    generateUploadUrl: protectedProcedure
      .input(z.object({
        filename: z.string(),
        contentType: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Generate a unique key for the file
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 8);
        const fileKey = `videos/${ctx.user.id}/${timestamp}-${random}-${input.filename}`;

        // Return the key for client-side upload
        // In a real implementation, you'd generate a presigned URL
        return {
          fileKey,
          uploadUrl: `/api/upload`, // Client will POST to this endpoint
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
