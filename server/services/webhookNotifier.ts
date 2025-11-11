import { Queue } from 'bullmq';
import nodemailer from 'nodemailer';

/**
 * Interface para webhook de notificação
 */
export interface Webhook {
  id: string;
  userId: string;
  url: string;
  events: ('job.completed' | 'job.failed')[];
  active: boolean;
  createdAt: Date;
}

/**
 * Armazenar webhooks em memória (em produção, usar banco de dados)
 */
const webhooks: Map<string, Webhook> = new Map();

/**
 * Configurar notificações de webhook para fila
 */
export function setupWebhookNotifications(videoQueue: Queue | null): void {
  if (!videoQueue) {
    console.log('[Webhooks] Fila não disponível, webhooks desativados');
    return;
  }

  try {
    // Listener para jobs completados
    (videoQueue as any).addEventListener('completed', async (job: any) => {
      console.log(`[Webhooks] Job ${job.id} completado`);
      
      // Enviar notificações para webhooks inscritos
      const webhookArray = Array.from(webhooks.values());
      for (const webhook of webhookArray) {
        if (webhook.active && webhook.events.includes('job.completed')) {
          await sendWebhookNotification(webhook, {
            event: 'job.completed',
            jobId: job.id,
            data: job.returnvalue,
            timestamp: new Date(),
          });
        }
      }

      // Enviar email de notificação
      if (job.data.userId) {
        await sendEmailNotification(job.data.userId, {
          subject: 'Seus clipes estão prontos!',
          message: `O processamento do vídeo foi concluído com sucesso. ${job.returnvalue?.clipsGenerated?.length || 0} clipes foram gerados.`,
          jobId: job.id,
        });
      }
    });

    // Listener para jobs falhados
    (videoQueue as any).addEventListener('failed', async (job: any, err: any) => {
      console.log(`[Webhooks] Job ${job?.id} falhou: ${err?.message}`);
      
      // Enviar notificações para webhooks inscritos
      const webhookArray2 = Array.from(webhooks.values());
      for (const webhook of webhookArray2) {
        if (webhook.active && webhook.events.includes('job.failed')) {
          await sendWebhookNotification(webhook, {
            event: 'job.failed',
            jobId: job?.id,
            error: err?.message,
            timestamp: new Date(),
          });
        }
      }

      // Enviar email de notificação de erro
      if (job?.data.userId) {
        await sendEmailNotification(job.data.userId, {
          subject: 'Erro ao processar vídeo',
          message: `O processamento do vídeo falhou: ${err?.message}`,
          jobId: job.id,
        });
      }
    });

    console.log('[Webhooks] Notificações de webhook configuradas');
  } catch (error) {
    console.error('[Webhooks] Erro ao configurar webhooks:', error);
  }
}

/**
 * Enviar notificação via webhook
 */
async function sendWebhookNotification(
  webhook: Webhook,
  payload: any
): Promise<void> {
  try {
    const response = await fetch(webhook.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Event': payload.event,
        'X-Webhook-Signature': generateSignature(payload),
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(
        `[Webhooks] Erro ao enviar webhook para ${webhook.url}: ${response.status}`
      );
    } else {
      console.log(`[Webhooks] Webhook enviado com sucesso para ${webhook.url}`);
    }
  } catch (error) {
    console.error(`[Webhooks] Erro ao enviar webhook:`, error);
  }
}

/**
 * Enviar notificação por email
 */
async function sendEmailNotification(
  userId: string,
  options: {
    subject: string;
    message: string;
    jobId?: string;
  }
): Promise<void> {
  try {
    // Verificar se SMTP está configurado
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT;
    const smtpUser = process.env.SMTP_USER;
    const smtpPassword = process.env.SMTP_PASSWORD;

    if (!smtpHost || !smtpPort || !smtpUser || !smtpPassword) {
      console.log('[Email] SMTP não configurado, email não será enviado');
      return;
    }

    // Criar transporter
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: parseInt(smtpPort),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
    });

    // Enviar email
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@darkclips.com',
      to: userId, // Em produção, buscar email do usuário no banco de dados
      subject: options.subject,
      html: `
        <h2>${options.subject}</h2>
        <p>${options.message}</p>
        ${options.jobId ? `<p><small>Job ID: ${options.jobId}</small></p>` : ''}
      `,
    });

    console.log(`[Email] Email enviado para ${userId}`);
  } catch (error) {
    console.error('[Email] Erro ao enviar email:', error);
  }
}

/**
 * Gerar assinatura para webhook
 */
function generateSignature(payload: any): string {
  const crypto = require('crypto');
  const secret = process.env.WEBHOOK_SECRET || 'default-secret';
  return crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');
}

/**
 * Registrar novo webhook
 */
export function registerWebhook(
  userId: string,
  url: string,
  events: ('job.completed' | 'job.failed')[] = ['job.completed']
): string {
  const id = `webhook-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  webhooks.set(id, {
    id,
    userId,
    url,
    events,
    active: true,
    createdAt: new Date(),
  });

  console.log(`[Webhooks] Webhook registrado: ${id}`);
  return id;
}

/**
 * Listar webhooks do usuário
 */
export function getUserWebhooks(userId: string): Webhook[] {
  return Array.from(webhooks.values()).filter((w) => w.userId === userId);
}

/**
 * Atualizar webhook
 */
export function updateWebhook(
  webhookId: string,
  updates: Partial<Webhook>
): boolean {
  const webhook = webhooks.get(webhookId);
  if (!webhook) {
    return false;
  }

  webhooks.set(webhookId, { ...webhook, ...updates });
  console.log(`[Webhooks] Webhook atualizado: ${webhookId}`);
  return true;
}

/**
 * Remover webhook
 */
export function removeWebhook(webhookId: string): boolean {
  const removed = webhooks.delete(webhookId);
  if (removed) {
    console.log(`[Webhooks] Webhook removido: ${webhookId}`);
  }
  return removed;
}
