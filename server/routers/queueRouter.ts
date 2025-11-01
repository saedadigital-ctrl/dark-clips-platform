import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import {
  enqueueVideoProcessing,
  getJobStatus,
  getUserProcessingJobs,
  getQueueStats,
} from "../services/processingQueue";

/**
 * Router tRPC para gerenciar fila de processamento de vídeos
 */
export const queueRouter = router({
  /**
   * Enfileirar vídeo para processamento
   */
  enqueue: protectedProcedure
    .input(z.object({
      videoUrl: z.string().url(),
      numberOfClips: z.number().min(1).max(20).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const job = await enqueueVideoProcessing(ctx.user.id, input.videoUrl);
        
        return {
          success: true,
          jobId: job.id,
          status: job.status,
          progress: job.progress,
          message: "Vídeo enfileirado para processamento",
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Erro desconhecido",
        };
      }
    }),

  /**
   * Obter status de um job
   */
  getStatus: protectedProcedure
    .input(z.object({
      jobId: z.string(),
    }))
    .query(({ input }) => {
      const job = getJobStatus(input.jobId);
      
      if (!job) {
        return {
          found: false,
          error: "Job não encontrado",
        };
      }

      return {
        found: true,
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        error: job.error,
        result: job.result,
        createdAt: job.createdAt,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
      };
    }),

  /**
   * Listar jobs do usuário
   */
  listJobs: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).optional(),
      offset: z.number().min(0).optional(),
    }))
    .query(({ ctx, input }) => {
      const jobs = getUserProcessingJobs(ctx.user.id);
      
      // Ordenar por data de criação (mais recentes primeiro)
      jobs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      // Aplicar paginação
      const limit = input.limit || 10;
      const offset = input.offset || 0;
      const paginated = jobs.slice(offset, offset + limit);

      return {
        total: jobs.length,
        limit,
        offset,
        jobs: paginated.map(job => ({
          jobId: job.id,
          videoUrl: job.videoUrl,
          status: job.status,
          progress: job.progress,
          createdAt: job.createdAt,
          startedAt: job.startedAt,
          completedAt: job.completedAt,
          error: job.error,
          result: job.result,
        })),
      };
    }),

  /**
   * Obter estatísticas da fila (apenas admin)
   */
  getStats: protectedProcedure
    .query(({ ctx }) => {
      // Verificar se é admin
      if (ctx.user.role !== "admin") {
        return {
          error: "Acesso negado",
        };
      }

      const stats = getQueueStats();
      
      return {
        success: true,
        stats: {
          total: stats.total,
          pending: stats.pending,
          processing: stats.processing,
          completed: stats.completed,
          failed: stats.failed,
          averageProcessingTime: Math.round(stats.averageProcessingTime),
        },
      };
    }),

  /**
   * Webhook para atualizar status em tempo real (para WebSocket)
   */
  subscribe: protectedProcedure
    .input(z.object({
      jobId: z.string(),
    }))
    .query(({ input }) => {
      // Em produção, usar WebSocket ou Server-Sent Events
      // Por enquanto, retornar status atual
      const job = getJobStatus(input.jobId);
      
      if (!job) {
        return {
          error: "Job não encontrado",
        };
      }

      return {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        timestamp: new Date(),
      };
    }),
});
