import { z } from "zod";
import { protectedProcedure, router, publicProcedure } from "../_core/trpc";
import {
  createVideo,
  createClip,
} from "../db";
import { processVideoWithFallback } from "../services/mockVideoProcessor";

/**
 * Router para processamento real de vídeos via Python
 */
export const videoProcessingRouter = router({
  // Endpoint público para testes com mock data
  processFromLinkPublic: publicProcedure
    .input(z.object({
      url: z.string().url(),
      numberOfClips: z.number().min(1).max(20).optional(),
      useMockData: z.boolean().optional(),
    }))
    .mutation(async ({ input }) => {
      try {
        const result = await processVideoWithFallback(
          input.url,
          input.numberOfClips || 5,
          input.useMockData !== false // Usar mock data por padrão
        );

        return {
          videoId: result.videoId,
          videoTitle: result.videoTitle,
          videoDuration: result.videoDuration,
          clipsGenerated: result.clipsGenerated,
          processingTime: result.processingTime,
          status: result.status,
          error: result.error,
        };
      } catch (error) {
        console.error("[Link Processing] Error:", error);
        return {
          videoId: `video_${Date.now()}`,
          videoTitle: "Erro no processamento",
          videoDuration: 0,
          clipsGenerated: [],
          processingTime: 0,
          status: "error" as const,
          error: error instanceof Error ? error.message : "Erro desconhecido",
        };
      }
    }),

  // Endpoint protegido para processamento real
  processFromLink: protectedProcedure
    .input(z.object({
      url: z.string().url(),
      numberOfClips: z.number().min(1).max(20).optional(),
      clipsFormat: z.enum(["vertical", "square", "horizontal"]).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Usar fallback com mock data se Python falhar
        const result = await processVideoWithFallback(
          input.url,
          input.numberOfClips || 5,
          false // Tentar Python primeiro
        );

        if (result.status === "error") {
          return {
            videoId: `video_${Date.now()}`,
            videoTitle: "Erro no processamento",
            videoDuration: 0,
            clipsGenerated: [],
            processingTime: 0,
            status: "error" as const,
            error: result.error,
          };
        }

        // Salvar no banco de dados
        const videoResult = await createVideo({
          userId: ctx.user.id,
          title: result.videoTitle,
          description: `Processado de ${input.url}`,
          sourceUrl: input.url,
          duration: result.videoDuration,
          s3Key: "",
          s3Url: "",
        });

        // Get video ID from result
        const videoId = (videoResult as any).insertId || 1;

        // Salvar clipes
        const savedClips = [];
        for (const clip of result.clipsGenerated) {
          await createClip({
            videoId: videoId as number,
            userId: ctx.user.id,
            title: clip.title,
            description: clip.description,
            startTime: Math.round(clip.startTime),
            duration: Math.round(clip.duration),
            s3Key: clip.previewUrl,
            s3Url: clip.previewUrl,
            format: clip.format,
            processingStatus: "completed" as const,
            publishStatus: "draft" as const,
          });
          savedClips.push({
            id: `clip_${Date.now()}_${Math.random().toString(36).substring(7)}`,
            startTime: Math.round(clip.startTime),
            duration: Math.round(clip.duration),
            title: clip.title,
            description: clip.description,
            viralScore: clip.viralScore,
            previewUrl: clip.previewUrl,
            format: clip.format,
            patterns: clip.patterns,
            recommendations: clip.recommendations,
          });
        }

        return {
          videoId: videoId.toString(),
          videoTitle: result.videoTitle,
          videoDuration: result.videoDuration,
          clipsGenerated: savedClips,
          processingTime: result.processingTime,
          status: "completed" as const,
        };
      } catch (error) {
        console.error("[Link Processing] Error:", error);
        return {
          videoId: `video_${Date.now()}`,
          videoTitle: "Erro no processamento",
          videoDuration: 0,
          clipsGenerated: [],
          processingTime: 0,
          status: "error" as const,
          error: error instanceof Error ? error.message : "Erro desconhecido",
        };
      }
    }),
});
