import { z } from 'zod';
import { publicProcedure, protectedProcedure, router } from '../_core/trpc';
import {
  enqueueVideoProcessing,
  getJobStatus,
  getUserJobs,
  getQueueStats,
  removeJob,
  isRedisAvailable,
} from '../services/videoProcessingQueue';

/**
 * Router para gerenciar fila de processamento de vídeos
 */
export const videoQueueRouter = router({
  /**
   * Enfileira um vídeo para processamento
   * Requer autenticação
   */
  enqueue: protectedProcedure
    .input(
      z.object({
        videoUrl: z.string().url('URL inválida'),
        numberOfClips: z.number().int().min(1).max(20).default(5),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const jobId = await enqueueVideoProcessing(
          input.videoUrl,
          input.numberOfClips,
          ctx.user?.id ? String(ctx.user.id) : undefined
        );

        return {
          success: true,
          jobId,
          message: 'Vídeo enfileirado para processamento',
        };
      } catch (error) {
        console.error('[Queue Router] Erro ao enfileirar:', error);
        throw new Error(
          error instanceof Error ? error.message : 'Erro ao enfileirar vídeo'
        );
      }
    }),

  /**
   * Obtém o status de um job
   * Público (qualquer pessoa pode verificar)
   */
  getStatus: publicProcedure
    .input(z.object({ jobId: z.string() }))
    .query(async ({ input }) => {
      try {
        const status = await getJobStatus(input.jobId);

        if (!status) {
          return {
            success: false,
            error: 'Job não encontrado',
          };
        }

        return {
          success: true,
          data: status,
        };
      } catch (error) {
        console.error('[Queue Router] Erro ao obter status:', error);
        throw new Error(
          error instanceof Error ? error.message : 'Erro ao obter status'
        );
      }
    }),

  /**
   * Lista todos os jobs do usuário
   * Requer autenticação
   */
  listUserJobs: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(100).default(10),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(async ({ input, ctx }) => {
      try {
        if (!ctx.user?.id) {
          throw new Error('Usuário não autenticado');
        }

        const jobs = await getUserJobs(String(ctx.user.id));

        // Aplicar paginação
        const paginated = jobs.slice(input.offset, input.offset + input.limit);

        return {
          success: true,
          data: paginated,
          total: jobs.length,
          limit: input.limit,
          offset: input.offset,
        };
      } catch (error) {
        console.error('[Queue Router] Erro ao listar jobs:', error);
        throw new Error(
          error instanceof Error ? error.message : 'Erro ao listar jobs'
        );
      }
    }),

  /**
   * Obtém estatísticas da fila
   * Apenas para admin
   */
  getStats: protectedProcedure.query(async ({ ctx }) => {
    try {
      // Verificar se é admin
      if (ctx.user?.role !== 'admin') {
        throw new Error('Acesso negado');
      }

      const stats = await getQueueStats();

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      console.error('[Queue Router] Erro ao obter stats:', error);
      throw new Error(
        error instanceof Error ? error.message : 'Erro ao obter estatísticas'
      );
    }
  }),

  /**
   * Remove um job da fila
   * Apenas para admin
   */
  removeJob: protectedProcedure
    .input(z.object({ jobId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        // Verificar se é admin
        if (ctx.user?.role !== 'admin') {
          throw new Error('Acesso negado');
        }

        const removed = await removeJob(input.jobId);

        if (!removed) {
          return {
            success: false,
            error: 'Job não encontrado',
          };
        }

        return {
          success: true,
          message: 'Job removido com sucesso',
        };
      } catch (error) {
        console.error('[Queue Router] Erro ao remover job:', error);
        throw new Error(
          error instanceof Error ? error.message : 'Erro ao remover job'
        );
      }
    }),

  /**
   * Verifica se Redis está disponível
   * Público
   */
  checkRedis: publicProcedure.query(async () => {
    try {
      const available = await isRedisAvailable();

      return {
        success: true,
        redisAvailable: available,
      };
    } catch (error) {
      console.error('[Queue Router] Erro ao verificar Redis:', error);
      return {
        success: false,
        redisAvailable: false,
        error:
          error instanceof Error ? error.message : 'Erro ao verificar Redis',
      };
    }
  }),
});
