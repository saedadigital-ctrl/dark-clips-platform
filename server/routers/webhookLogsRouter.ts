import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { listWebhookLogs, getWebhookLogStats } from '../services/supabaseClient';

/**
 * Router para gerenciar logs de webhooks
 */
export const webhookLogsRouter = router({
  /**
   * Listar logs de webhooks do usuário
   */
  list: protectedProcedure
    .input(
      z.object({
        webhookId: z.string().optional(),
        status: z.enum(['success', 'error']).optional(),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const logs = await listWebhookLogs(ctx.user.id.toString(), {
          webhookId: input.webhookId,
          status: input.status,
          limit: input.limit,
          offset: input.offset,
        });

        return {
          success: true,
          logs,
          hasMore: logs.length === input.limit,
        };
      } catch (error) {
        console.error('[WebhookLogs] Erro ao listar logs:', error);
        return {
          success: false,
          logs: [],
          hasMore: false,
          error: error instanceof Error ? error.message : 'Erro desconhecido',
        };
      }
    }),

  /**
   * Obter estatísticas de logs
   */
  stats: protectedProcedure
    .input(
      z.object({
        webhookId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const stats = await getWebhookLogStats(
          ctx.user.id.toString(),
          input.webhookId
        );

        return {
          success: true,
          stats,
        };
      } catch (error) {
        console.error('[WebhookLogs] Erro ao obter estatísticas:', error);
        return {
          success: false,
          stats: { total: 0, success: 0, errors: 0, successRate: 0 },
          error: error instanceof Error ? error.message : 'Erro desconhecido',
        };
      }
    }),
});
