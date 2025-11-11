import { Queue } from 'bullmq';
import nodemailer from 'nodemailer';
import {
  createNotification,
  updateNotificationStatus,
  logWebhookAttempt,
  getUserWebhooks,
  isSupabaseAvailable,
} from './supabaseClient';

/**
 * Configurar notificações de webhook usando Supabase
 */
export function setupWebhookNotificationsSupabase(videoQueue: Queue | null): void {
  if (!videoQueue) {
    console.log('[Webhooks] Fila não disponível, webhooks desativados');
    return;
  }

  if (!isSupabaseAvailable()) {
    console.log('[Webhooks] Supabase não disponível, webhooks desativados');
    return;
  }

  try {
    // Listener para jobs completados
    (videoQueue as any).addEventListener('completed', async (job: any) => {
      console.log(`[Webhooks] Job ${job.id} completado`);
      
      const userId = job.data.userId;
      if (!userId) {
        console.log('[Webhooks] Job sem userId, ignorando');
        return;
      }

      // Obter webhooks do usuário
      const webhooks = await getUserWebhooks(userId);
      const activeWebhooks = webhooks.filter((w) => w.active && w.events.includes('job.completed'));

      for (const webhook of activeWebhooks) {
        // Criar notificação no Supabase
        const notification = await createNotification(
          userId,
          webhook.id,
          'job.completed',
          job.id,
          {
            jobId: job.id,
            clipsGenerated: job.returnvalue?.clipsGenerated?.length || 0,
            data: job.returnvalue,
            timestamp: new Date().toISOString(),
          }
        );

        if (notification) {
          // Enviar webhook
          await sendWebhookNotification(webhook.url, notification, job.returnvalue);
        }
      }

      // Enviar email de notificação
      await sendEmailNotification(userId, {
        subject: 'Seus clipes estão prontos!',
        message: `O processamento do vídeo foi concluído com sucesso. ${job.returnvalue?.clipsGenerated?.length || 0} clipes foram gerados.`,
        jobId: job.id,
      });
    });

    // Listener para jobs falhados
    (videoQueue as any).addEventListener('failed', async (job: any, err: any) => {
      console.log(`[Webhooks] Job ${job?.id} falhou: ${err?.message}`);
      
      const userId = job?.data?.userId;
      if (!userId) {
        console.log('[Webhooks] Job sem userId, ignorando');
        return;
      }

      // Obter webhooks do usuário
      const webhooks = await getUserWebhooks(userId);
      const activeWebhooks = webhooks.filter((w) => w.active && w.events.includes('job.failed'));

      for (const webhook of activeWebhooks) {
        // Criar notificação no Supabase
        const notification = await createNotification(
          userId,
          webhook.id,
          'job.failed',
          job?.id,
          {
            jobId: job?.id,
            error: err?.message,
            timestamp: new Date().toISOString(),
          }
        );

        if (notification) {
          // Enviar webhook
          await sendWebhookNotification(webhook.url, notification, {
            error: err?.message,
          });
        }
      }

      // Enviar email de notificação de erro
      await sendEmailNotification(userId, {
        subject: 'Erro ao processar vídeo',
        message: `O processamento do vídeo falhou: ${err?.message}`,
        jobId: job?.id,
      });
    });

    console.log('[Webhooks] Notificações de webhook (Supabase) configuradas');
  } catch (error) {
    console.error('[Webhooks] Erro ao configurar webhooks:', error);
  }
}

/**
 * Enviar notificação via webhook
 */
async function sendWebhookNotification(
  url: string,
  notification: any,
  payload: any
): Promise<void> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Event': notification.event,
        'X-Webhook-Signature': generateSignature(payload),
      },
      body: JSON.stringify({
        event: notification.event,
        jobId: notification.job_id,
        payload,
        timestamp: new Date().toISOString(),
      }),
    });

    const status = response.ok ? 'sent' : 'failed';
    const errorMessage = !response.ok ? `HTTP ${response.status}` : undefined;

    // Atualizar status da notificação no Supabase
    await updateNotificationStatus(notification.id, status, errorMessage);

    // Registrar tentativa no log
    await logWebhookAttempt(
      notification.webhook_id,
      notification.id,
      notification.event,
      {
        event: notification.event,
        jobId: notification.job_id,
        payload,
      },
      response.status,
      await response.text(),
      errorMessage
    );

    if (response.ok) {
      console.log(`[Webhooks] Webhook enviado com sucesso para ${url}`);
    } else {
      console.error(
        `[Webhooks] Erro ao enviar webhook para ${url}: ${response.status}`
      );
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
    
    // Atualizar status como falha
    await updateNotificationStatus(notification.id, 'failed', errorMessage);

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
