import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import {
  createWebhook,
  getUserWebhooks,
  updateWebhook,
  deleteWebhook,
  isSupabaseAvailable,
} from '../services/supabaseClient';

/**
 * Router tRPC para gerenciar webhooks
 */
export const webhookRouter = router({
  /**
   * Criar novo webhook
   */
  create: protectedProcedure
    .input(
      z.object({
        url: z.string().url('URL inválida'),
        events: z.array(z.enum(['job.completed', 'job.failed'])).default(['job.completed']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error('Usuário não autenticado');
      }

      if (!isSupabaseAvailable()) {
        return {
          success: false,
          error: 'Supabase não está disponível',
        };
      }

      const webhook = await createWebhook(ctx.user.id, input.url, input.events);

      if (!webhook) {
        return {
          success: false,
          error: 'Erro ao criar webhook',
        };
      }

      return {
        success: true,
        webhook,
      };
    }),

  /**
   * Listar webhooks do usuário
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new Error('Usuário não autenticado');
    }

    if (!isSupabaseAvailable()) {
      return {
        webhooks: [],
        message: 'Supabase não está disponível',
      };
    }

    const webhooks = await getUserWebhooks(ctx.user.id);

    return {
      webhooks,
      total: webhooks.length,
    };
  }),

  /**
   * Atualizar webhook
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid('ID inválido'),
        url: z.string().url('URL inválida').optional(),
        events: z.array(z.enum(['job.completed', 'job.failed'])).optional(),
        active: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error('Usuário não autenticado');
      }

      if (!isSupabaseAvailable()) {
        return {
          success: false,
          error: 'Supabase não está disponível',
        };
      }

      // Verificar se webhook pertence ao usuário
      const webhooks = await getUserWebhooks(ctx.user.id);
      const webhook = webhooks.find((w) => w.id === input.id);

      if (!webhook) {
        return {
          success: false,
          error: 'Webhook não encontrado',
        };
      }

      const updated = await updateWebhook(input.id, {
        url: input.url || webhook.url,
        events: input.events || webhook.events,
        active: input.active !== undefined ? input.active : webhook.active,
      });

      if (!updated) {
        return {
          success: false,
          error: 'Erro ao atualizar webhook',
        };
      }

      return {
        success: true,
        webhook: updated,
      };
    }),

  /**
   * Deletar webhook
   */
  delete: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid('ID inválido'),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error('Usuário não autenticado');
      }

      if (!isSupabaseAvailable()) {
        return {
          success: false,
          error: 'Supabase não está disponível',
        };
      }

      // Verificar se webhook pertence ao usuário
      const webhooks = await getUserWebhooks(ctx.user.id);
      const webhook = webhooks.find((w) => w.id === input.id);

      if (!webhook) {
        return {
          success: false,
          error: 'Webhook não encontrado',
        };
      }

      const success = await deleteWebhook(input.id);

      if (!success) {
        return {
          success: false,
          error: 'Erro ao deletar webhook',
        };
      }

      return {
        success: true,
        message: 'Webhook deletado com sucesso',
      };
    }),

  /**
   * Testar webhook
   */
  test: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid('ID inválido'),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error('Usuário não autenticado');
      }

      // Verificar se webhook pertence ao usuário
      const webhooks = await getUserWebhooks(ctx.user.id);
      const webhook = webhooks.find((w) => w.id === input.id);

      if (!webhook) {
        return {
          success: false,
          error: 'Webhook não encontrado',
        };
      }

      try {
        // Enviar teste de webhook
        const testPayload = {
          event: 'webhook.test',
          timestamp: new Date().toISOString(),
          jobId: 'test-' + Date.now(),
          message: 'Este é um teste de webhook',
        };

        const response = await fetch(webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Event': 'webhook.test',
          },
          body: JSON.stringify(testPayload),
        });

        if (!response.ok) {
          return {
            success: false,
            error: `Webhook retornou status ${response.status}`,
            statusCode: response.status,
          };
        }

        return {
          success: true,
          message: 'Webhook testado com sucesso',
          statusCode: response.status,
        };
      } catch (error) {
        return {
          success: false,
          error: `Erro ao testar webhook: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        };
      }
    }),
});
