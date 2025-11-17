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
 * Valida se um domínio é público (SSRF prevention para webhooks)
 */
const isPublicDomain = (hostname: string): boolean => {
  const privateIPPatterns = [
    /^127\./, // localhost
    /^192\.168\./, // private
    /^10\./, // private
    /^172\.(1[6-9]|2[0-9]|3[01])\./, // private
    /^169\.254\./, // link-local
    /^::1/, // IPv6 localhost
    /^fc00:|^fd00:/, // IPv6 private
  ];

  if (privateIPPatterns.some((pattern) => pattern.test(hostname))) {
    return false;
  }

  // Rejeitar localhost
  if (hostname === 'localhost' || hostname === '::1') {
    return false;
  }

  return true;
};

/**
 * Schema de validação para URL de webhook com proteção SSRF
 */
const webhookUrlSchema = z
  .string()
  .url('URL inválida')
  .refine(
    (url) => {
      try {
        const { hostname } = new URL(url);
        return isPublicDomain(hostname);
      } catch {
        return false;
      }
    },
    { message: 'URL deve ser acessível publicamente' }
  );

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
        url: webhookUrlSchema,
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
        url: webhookUrlSchema.optional(),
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
