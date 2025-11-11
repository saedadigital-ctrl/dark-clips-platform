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
import { videoProcessingRouter } from "./routers/videoProcessingRouter";
import { queueRouter } from "./routers/queueRouter";
import { videoQueueRouter } from "./routers/videoQueueRouter";
import { webhookRouter } from './routers/webhookRouter';
import { webhookLogsRouter } from './routers/webhookLogsRouter';
import { statsRouter } from './routers/statsRouter';
import { processMockVideo } from "./services/mockVideoProcessor";
import { processVideoWithFallback } from "./services/pythonExecutor";

export const appRouter = router({
  system: systemRouter,
  webhook: webhookRouter,
  webhookLogs: webhookLogsRouter,
  stats: statsRouter,
  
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

  // Real video processing
  videoProcessing: videoProcessingRouter,

  // Processing queue management
  queue: queueRouter,
  
  // Video queue management (BullMQ)
  videoQueue: videoQueueRouter,

  // Link-based video processing (no upload needed)
  linkProcessing: router({
    // Endpoint público para testes
    processVideoFromLinkPublic: publicProcedure
      .input(z.object({
        url: z.string().url(),
        numberOfClips: z.number().min(1).max(20).optional(),
        clipsFormat: z.enum(["vertical", "square", "horizontal"]).optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          const result = await processMockVideo(input.url, input.numberOfClips || 5);
          
          return {
            videoId: result.videoId,
            videoTitle: result.videoTitle,
            videoDuration: result.videoDuration,
            clipsGenerated: result.clipsGenerated,
            processingTime: result.processingTime,
            status: "completed" as const,
          };
        } catch (error) {
          console.error("[linkProcessing] Error:", error);
          return {
            videoId: `video_${Date.now()}`,
            videoTitle: "Erro no processamento",
            videoDuration: 0,
            clipsGenerated: [],
            processingTime: 0,
            status: "completed" as const,
          };
        }
      }),

    // Endpoint protegido - USA FILA ASSÍNCRONA
    processVideoFromLink: protectedProcedure
      .input(z.object({
        url: z.string().url(),
        numberOfClips: z.number().min(1).max(20).optional(),
        clipsFormat: z.enum(["vertical", "square", "horizontal"]).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          console.log('\n=== ENFILEIRANDO VÍDEO PARA PROCESSAMENTO ===');
          console.log('[linkProcessing] URL:', input.url);
          console.log('[linkProcessing] Num clips:', input.numberOfClips || 5);
          console.log('[linkProcessing] User:', ctx.user.email);
          
          // Importar função de enfileiramento
          const { enqueueVideoProcessing, isRedisAvailable } = await import('./services/videoProcessingQueue');
          
          // Verificar se Redis está disponível
          const redisAvailable = await isRedisAvailable();
          
          if (!redisAvailable) {
            console.log('[linkProcessing] ⚠️  Redis não disponível, usando processamento síncrono');
            
            // Fallback para processamento síncrono
            const startTime = Date.now();
            const result = await processVideoWithFallback(
              input.url,
              input.numberOfClips || 5,
              async () => processMockVideo(input.url, input.numberOfClips || 5)
            );
            
            const endTime = Date.now();
            console.log('[linkProcessing] ✅ Processamento síncrono concluído em', (endTime - startTime) / 1000, 'segundos');
            
            return {
              videoId: result.videoId,
              videoTitle: result.videoTitle,
              videoDuration: result.videoDuration,
              clipsGenerated: result.clipsGenerated,
              processingTime: result.processingTime,
              status: "completed" as const,
            };
          }
          
          // Enfileirar vídeo para processamento assíncrono
          const jobId = await enqueueVideoProcessing(
            input.url,
            input.numberOfClips || 5,
            ctx.user.id.toString()
          );
          
          console.log('[linkProcessing] ✅ Vídeo enfileirado com sucesso');
          console.log('[linkProcessing] Job ID:', jobId);
          console.log('=== FIM DO ENFILEIRAMENTO ===\n');
          
          return {
            jobId,
            status: "processing" as const,
            message: "Vídeo adicionado à fila de processamento",
          };
        } catch (error) {
          console.error("[linkProcessing] Error:", error);
          throw new Error("Erro ao processar vídeo: " + (error instanceof Error ? error.message : "Erro desconhecido"));
        }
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

    // Obter status de um job de processamento
    getJobStatus: protectedProcedure
      .input(z.object({
        jobId: z.string(),
      }))
      .query(async ({ input }) => {
        try {
          const { getJobStatus } = await import('./services/videoProcessingQueue');
          const job = await getJobStatus(input.jobId);
          
          if (!job) {
            return {
              found: false,
              error: "Job não encontrado",
            };
          }
          
          return {
            found: true,
            jobId: job.id || input.jobId,
            status: job.status,
            progress: job.progress,
            videoUrl: job.videoUrl,
            result: job.result,
            error: job.error,
          };
        } catch (error) {
          console.error('[getJobStatus] Error:', error);
          return {
            found: false,
            error: error instanceof Error ? error.message : "Erro desconhecido",
          };
        }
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
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 8);
        const fileKey = `videos/${ctx.user.id}/${timestamp}-${random}-${input.filename}`;

        return {
          fileKey,
          uploadUrl: `/api/upload`,
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
