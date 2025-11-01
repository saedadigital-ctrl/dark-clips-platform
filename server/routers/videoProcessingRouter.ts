import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  createVideo,
  createClip,
} from "../db";

/**
 * Router para processamento real de vídeos via Python
 */
export const videoProcessingRouter = router({
  processFromLink: protectedProcedure
    .input(z.object({
      url: z.string().url(),
      numberOfClips: z.number().min(1).max(20).optional(),
      clipsFormat: z.enum(["vertical", "square", "horizontal"]).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Import Python processor
        const { processVideoWithTimeout, formatProcessingResult } = await import(
          "../services/pythonVideoProcessor"
        );

        const startTime = Date.now();

        // Process video with Python
        const result = await processVideoWithTimeout(
          input.url,
          30 * 60 * 1000, // 30 minute timeout
          {
            numClips: input.numberOfClips || 5,
            clipLength: 60,
            modelSize: "base",
          }
        );

        const processingTime = Date.now() - startTime;

        // Format result
        const formatted = formatProcessingResult(result);

        if (!formatted.success) {
          return {
            videoId: `video_${Date.now()}`,
            videoTitle: "Erro no processamento",
            videoDuration: 0,
            clipsGenerated: [],
            processingTime,
            status: "error",
            error: formatted.error,
          };
        }

        // Save to database
        const videoResult = await createVideo({
          userId: ctx.user.id,
          title: `Video ${new Date().toLocaleDateString("pt-BR")}`,
          description: `Processado de ${input.url}`,
          sourceUrl: input.url,
          duration: 0,
          s3Key: "",
          s3Url: "",
        });

        // Get video ID from result
        const videoId = (videoResult as any).insertId || 1;

        // Save clips
        const savedClips = [];
        for (const clip of formatted.clips) {
          await createClip({
            videoId: videoId as number,
            userId: ctx.user.id,
            title: clip.title,
            description: clip.description,
            startTime: Math.round(clip.startTime),
            duration: Math.round(clip.duration),
            s3Key: clip.previewUrl,
            s3Url: clip.previewUrl,
            format: clip.format as "vertical" | "square" | "horizontal",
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
          videoTitle: `Video ${new Date().toLocaleDateString("pt-BR")}`,
          videoDuration: 0,
          clipsGenerated: savedClips,
          processingTime,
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
          status: "error",
          error: error instanceof Error ? error.message : "Erro desconhecido",
        };
      }
    }),
});
