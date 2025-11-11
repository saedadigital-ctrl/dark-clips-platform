import { createClient } from '@supabase/supabase-js';

/**
 * Cliente Supabase para persistência de webhooks e notificações
 */

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

let supabase: ReturnType<typeof createClient> | null = null;

/**
 * Obter cliente Supabase
 */
export function getSupabaseClient() {
  if (!supabase && supabaseUrl && supabaseKey) {
    supabase = createClient(supabaseUrl, supabaseKey);
    console.log('[Supabase] Cliente inicializado');
  }
  return supabase;
}

/**
 * Verificar se Supabase está disponível
 */
export function isSupabaseAvailable(): boolean {
  return !!getSupabaseClient();
}

/**
 * Interface para Webhook
 */
export interface Webhook {
  id: string;
  user_id: number;
  url: string;
  events: string[];
  active: boolean;
  secret?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Interface para Notificação
 */
export interface Notification {
  id: string;
  user_id: number;
  webhook_id: string;
  event: string;
  job_id?: string;
  status: 'pending' | 'sent' | 'failed';
  payload?: any;
  error_message?: string;
  retry_count: number;
  max_retries: number;
  created_at: string;
  updated_at: string;
}

/**
 * Interface para Job de Processamento
 */
export interface ProcessingJob {
  id: string;
  user_id: number;
  video_url: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  total_clips?: number;
  generated_clips?: any;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Criar webhook
 */
export async function createWebhook(
  userId: number,
  url: string,
  events: string[] = ['job.completed']
): Promise<Webhook | null> {
  const client = getSupabaseClient();
  if (!client) {
    console.log('[Supabase] Cliente não disponível');
    return null;
  }

  try {
    const { data, error } = await (client as any)
      .from('webhooks')
      .insert([
        {
          user_id: userId,
          url,
          events,
          active: true,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('[Supabase] Erro ao criar webhook:', error);
      return null;
    }

    console.log('[Supabase] Webhook criado:', data.id);
    return data;
  } catch (error) {
    console.error('[Supabase] Erro ao criar webhook:', error);
    return null;
  }
}

/**
 * Listar webhooks do usuário
 */
export async function getUserWebhooks(userId: number): Promise<Webhook[]> {
  const client = getSupabaseClient();
  if (!client) {
    return [];
  }

  try {
    const { data, error } = await client
      .from('webhooks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Supabase] Erro ao listar webhooks:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('[Supabase] Erro ao listar webhooks:', error);
    return [];
  }
}

/**
 * Atualizar webhook
 */
export async function updateWebhook(
  webhookId: string,
  updates: Partial<Webhook>
): Promise<Webhook | null> {
  const client = getSupabaseClient();
  if (!client) {
    return null;
  }

  try {
    const { data, error } = await (client as any)
      .from('webhooks')
      .update(updates)
      .eq('id', webhookId)
      .select()
      .single();

    if (error) {
      console.error('[Supabase] Erro ao atualizar webhook:', error);
      return null;
    }

    console.log('[Supabase] Webhook atualizado:', webhookId);
    return data;
  } catch (error) {
    console.error('[Supabase] Erro ao atualizar webhook:', error);
    return null;
  }
}

/**
 * Deletar webhook
 */
export async function deleteWebhook(webhookId: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) {
    return false;
  }

  try {
    const { error } = await client
      .from('webhooks')
      .delete()
      .eq('id', webhookId);

    if (error) {
      console.error('[Supabase] Erro ao deletar webhook:', error);
      return false;
    }

    console.log('[Supabase] Webhook deletado:', webhookId);
    return true;
  } catch (error) {
    console.error('[Supabase] Erro ao deletar webhook:', error);
    return false;
  }
}

/**
 * Criar notificação
 */
export async function createNotification(
  userId: number,
  webhookId: string,
  event: string,
  jobId?: string,
  payload?: any
): Promise<Notification | null> {
  const client = getSupabaseClient();
  if (!client) {
    return null;
  }

  try {
    const { data, error } = await (client as any)
      .from('notifications')
      .insert([
        {
          user_id: userId,
          webhook_id: webhookId,
          event,
          job_id: jobId,
          payload,
          status: 'pending',
          retry_count: 0,
          max_retries: 5,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('[Supabase] Erro ao criar notificação:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('[Supabase] Erro ao criar notificação:', error);
    return null;
  }
}

/**
 * Atualizar status de notificação
 */
export async function updateNotificationStatus(
  notificationId: string,
  status: 'pending' | 'sent' | 'failed',
  errorMessage?: string
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) {
    return false;
  }

  try {
    const { error } = await (client as any)
      .from('notifications')
      .update({
        status,
        error_message: errorMessage,
        updated_at: new Date().toISOString(),
      })
      .eq('id', notificationId);

    if (error) {
      console.error('[Supabase] Erro ao atualizar notificação:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Supabase] Erro ao atualizar notificação:', error);
    return false;
  }
}

/**
 * Criar job de processamento
 */
export async function createProcessingJob(
  userId: number,
  videoUrl: string
): Promise<ProcessingJob | null> {
  const client = getSupabaseClient();
  if (!client) {
    return null;
  }

  try {
    const { data, error } = await (client as any)
      .from('processing_jobs')
      .insert([
        {
          user_id: userId,
          video_url: videoUrl,
          status: 'pending',
          progress: 0,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('[Supabase] Erro ao criar job:', error);
      return null;
    }

    console.log('[Supabase] Job criado:', data.id);
    return data;
  } catch (error) {
    console.error('[Supabase] Erro ao criar job:', error);
    return null;
  }
}

/**
 * Atualizar job de processamento
 */
export async function updateProcessingJob(
  jobId: string,
  updates: Partial<ProcessingJob>
): Promise<ProcessingJob | null> {
  const client = getSupabaseClient();
  if (!client) {
    return null;
  }

  try {
    const { data, error } = await (client as any)
      .from('processing_jobs')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .select()
      .single();

    if (error) {
      console.error('[Supabase] Erro ao atualizar job:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('[Supabase] Erro ao atualizar job:', error);
    return null;
  }
}

/**
 * Registrar log de webhook
 */
export async function logWebhookAttempt(
  webhookId: string,
  notificationId: string,
  event: string,
  requestBody: any,
  responseStatus?: number,
  responseBody?: string,
  errorMessage?: string
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) {
    return false;
  }

  try {
    const { error } = await (client as any)
      .from('webhook_logs')
      .insert([
        {
          webhook_id: webhookId,
          notification_id: notificationId,
          event,
          request_body: requestBody,
          response_status: responseStatus,
          response_body: responseBody,
          error_message: errorMessage,
        },
      ]);

    if (error) {
      console.error('[Supabase] Erro ao registrar log:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Supabase] Erro ao registrar log:', error);
    return false;
  }
}
