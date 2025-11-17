import { z } from 'zod';
import { publicProcedure, protectedProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';
import {
  enqueueVideoProcessing,
  getJobStatus,
  getUserJobs,
  getQueueStats,
  removeJob,
  isRedisAvailable,
} from '../services/videoProcessingQueue';

/**
 * Valida se um IP é privado (SSRF prevention)
 */
const isPrivateIP = (hostname: string): boolean => {
  const privateIPPatterns = [
    /^127\./, // 127.0.0.0/8 (localhost)
    /^192\.168\./, // 192.168.0.0/16
    /^10\./, // 10.0.0.0/8
    /^172\.(1[6-9]|2[0-9]|3[01])\./, // 172.16.0.0/12
    /^169\.254\./, // 169.254.0.0/16 (link-local)
    /^::1/, // IPv6 localhost
    /^fc00:|^fd00:/, // IPv6 private
  ];

  return privateIPPatterns.some((pattern) => pattern.test(hostname));
};

/**
 * Valida se uma plataforma de vídeo é permitida
 */
const isAllowedVideoProvider = (hostname: string): boolean => {
  const allowedDomains = [
    'youtube.com',
    'youtu.be',
    'vimeo.com',
    'instagram.com',
    'tiktok.com',
    'rumble.com',
    'dailymotion.com',
  ];

  return allowedDomains.some((domain) => hostname.includes(domain));
};

/**
 * Schema de validação para URL de vídeo com proteção SSRF
 */
const videoUrlSchema = z
  .string()
  .url('URL inválida')
  .refine(
    (url) => {
      try {
        const { hostname } = new URL(url);

        // Rejeitar IPs privados
        if (isPrivateIP(hostname)) {
          return false;
        }

        // Apenas permitir plataformas de vídeo conhecidas
        if (!isAllowedVideoProvider(hostname)) {
          return false;
        }

        return true;
      } catch {
        return false;
      }
    },
    {
      message: 'URL deve ser de YouTube, Vimeo, Instagram, TikTok, Rumble ou Dailymotion',
    }
  );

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
        videoUrl: videoUrlSchema,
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
