import { Queue, Worker, QueueEvents, Job } from 'bullmq';
import { Redis } from 'ioredis';
import { processVideoWithFallback } from './pythonExecutor';
import { processMockVideo } from './mockVideoProcessor';
import { storagePut } from '../storage';
import { readFile } from 'fs/promises';
import { basename } from 'path';

/**
 * Interface para job de processamento de vídeo
 */
export interface VideoProcessingJob {
  id: string | undefined;
  userId?: string;
  videoUrl: string;
  numberOfClips: number;
  createdAt: Date;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  result?: any;
  error?: string;
}

/**
 * Configuração do Redis
 */
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  maxRetriesPerRequest: null,
};

/**
 * Instância do Redis
 */
let redis: Redis | null = null;

/**
 * Fila de processamento de vídeos
 */
let videoQueue: Queue | null = null;

/**
 * Worker para processar jobs
 */
let videoWorker: Worker | null = null;

/**
 * Eventos da fila
 */
let queueEvents: QueueEvents | null = null;

/**
 * Inicializa a fila de processamento
 */
export async function initializeQueue(): Promise<void> {
  try {
    // Conectar ao Redis
    redis = new Redis(redisConfig);
    
    // Testar conexão
    await redis.ping();
    console.log('[Queue] Conectado ao Redis com sucesso');

    // Criar fila
    videoQueue = new Queue('video-processing', {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: {
          age: 3600, // Manter por 1 hora
        },
        removeOnFail: {
          age: 86400, // Manter por 24 horas
        },
      },
    });

    // Criar worker
    videoWorker = new Worker('video-processing', processVideoJob, {
      connection: redis,
      concurrency: 2, // Processar 2 vídeos simultaneamente
    });

    // Criar eventos da fila
    queueEvents = new QueueEvents('video-processing', { connection: redis });

    // Event listeners
    videoWorker.on('completed', (job) => {
      console.log(`[Queue] Job ${job.id} concluído`);
    });

    videoWorker.on('failed', (job, err) => {
      console.error(`[Queue] Job ${job?.id} falhou:`, err?.message);
    });

    videoWorker.on('progress', (job, progress) => {
      console.log(`[Queue] Job ${job.id} progresso: ${progress}%`);
    });

    queueEvents.on('completed', ({ jobId }) => {
      console.log(`[Queue] Evento: Job ${jobId} completado`);
    });

    queueEvents.on('failed', ({ jobId, failedReason }) => {
      console.log(`[Queue] Evento: Job ${jobId} falhou - ${failedReason}`);
    });

    console.log('[Queue] Fila de processamento inicializada com sucesso');
  } catch (error) {
    console.error('[Queue] Erro ao inicializar fila:', error);
    throw error;
  }
}

/**
 * Função worker para processar jobs
 */
async function processVideoJob(job: Job): Promise<any> {
  try {
    const { videoUrl, numberOfClips, useMock = false } = job.data;

    console.log(`[Worker] ========== INICIANDO JOB ${job.id} ==========`);
    console.log(`[Worker] URL: ${videoUrl}`);
    console.log(`[Worker] Número de clipes: ${numberOfClips}`);
    console.log(`[Worker] Usar mock: ${useMock}`);

    // Atualizar progresso
    await job.updateProgress(10);

    // Processar vídeo
    const result = await processVideoWithFallback(
      videoUrl,
      numberOfClips,
      () => processMockVideo(videoUrl, numberOfClips)
    );

    await job.updateProgress(50);

    // Upload dos clipes para S3
    if (result.clipsGenerated && result.clipsGenerated.length > 0) {
      console.log(`[Worker] Fazendo upload de ${result.clipsGenerated.length} clipes para S3...`);
      
      const uploadedClips = await Promise.all(
        result.clipsGenerated.map(async (clip: any, index: number) => {
          try {
            // Ler arquivo MP4 local
            const fileBuffer = await readFile(clip.file);
            
            // Gerar key único para S3
            const fileName = basename(clip.file);
            const s3Key = `clips/${job.id}/${fileName}`;
            
            // Upload para S3
            const { url } = await storagePut(s3Key, fileBuffer, 'video/mp4');
            
            console.log(`[Worker] Clip ${index + 1} uploaded: ${url}`);
            
            return {
              ...clip,
              url, // URL pública do S3
              s3Key,
            };
          } catch (error) {
            console.error(`[Worker] Erro ao fazer upload do clip ${index + 1}:`, error);
            return clip; // Retorna clip original sem URL se falhar
          }
        })
      );
      
      result.clipsGenerated = uploadedClips;
    }

    await job.updateProgress(100);

    return {
      success: true,
      data: result,
      jobId: job.id,
      completedAt: new Date(),
    };
  } catch (error) {
    console.error(`[Worker] Erro ao processar job ${job.id}:`, error);
    throw error;
  }
}

/**
 * Enfileira um vídeo para processamento
 */
export async function enqueueVideoProcessing(
  videoUrl: string,
  numberOfClips: number = 5,
  userId?: string
): Promise<string> {
  if (!videoQueue) {
    throw new Error('Fila não inicializada');
  }

  const job = await videoQueue.add(
    'process-video',
    {
      videoUrl,
      numberOfClips,
      userId,
    },
    {
      jobId: `video-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      priority: userId ? 10 : 5, // Usuários autenticados têm prioridade
    }
  );

  console.log(`[Queue] Job enfileirado: ${job.id}`);
  return job.id || 'unknown';
}

/**
 * Obtém o status de um job
 */
export async function getJobStatus(jobId: string): Promise<VideoProcessingJob | null> {
  if (!videoQueue) {
    throw new Error('Fila não inicializada');
  }

  const job = await videoQueue.getJob(jobId);

  if (!job || !job.id) {
    return null;
  }

  const state = await job.getState();
  const progressValue = typeof job.progress === 'number' ? job.progress : 0;
  const data = job.data;

  return {
    id: job.id,
    userId: data.userId,
    videoUrl: data.videoUrl,
    numberOfClips: data.numberOfClips,
    createdAt: new Date(job.timestamp),
    status: state as any,
    progress: progressValue,
    result: job.returnvalue,
    error: job.failedReason,
  };
}

/**
 * Lista todos os jobs do usuário
 */
export async function getUserJobs(userId: string): Promise<VideoProcessingJob[]> {
  if (!videoQueue) {
    throw new Error('Fila não inicializada');
  }

  const jobs = await videoQueue.getJobs(['completed', 'failed', 'active', 'waiting']);
  
  return jobs
    .filter((job) => job.id && job.data.userId === userId)
    .map((job) => {
      const progressValue = typeof job.progress === 'number' ? job.progress : 0;
      return {
        id: job.id as string,
        userId: job.data.userId,
        videoUrl: job.data.videoUrl,
        numberOfClips: job.data.numberOfClips,
        createdAt: new Date(job.timestamp),
        status: job.getState() as any,
        progress: progressValue,
        result: job.returnvalue,
        error: job.failedReason,
      };
    });
}

/**
 * Obtém estatísticas da fila
 */
export async function getQueueStats() {
  if (!videoQueue) {
    throw new Error('Fila não inicializada');
  }

  const counts = await videoQueue.getJobCounts();
  const activeJobs = await videoQueue.getActiveCount();
  const waitingJobs = await videoQueue.getWaitingCount();
  const completedJobs = await videoQueue.getCompletedCount();
  const failedJobs = await videoQueue.getFailedCount();

  return {
    active: activeJobs,
    waiting: waitingJobs,
    completed: completedJobs,
    failed: failedJobs,
    total: activeJobs + waitingJobs + completedJobs + failedJobs,
    counts,
  };
}

/**
 * Remove um job da fila
 */
export async function removeJob(jobId: string): Promise<boolean> {
  if (!videoQueue) {
    throw new Error('Fila não inicializada');
  }

  const job = await videoQueue.getJob(jobId);
  if (!job) {
    return false;
  }

  await job.remove();
  return true;
}

/**
 * Limpa a fila
 */
export async function clearQueue(): Promise<void> {
  if (!videoQueue) {
    throw new Error('Fila não inicializada');
  }

  await videoQueue.clean(0, 100000);
  console.log('[Queue] Fila limpa');
}

/**
 * Fecha a fila e conexões
 */
export async function closeQueue(): Promise<void> {
  try {
    if (videoWorker) {
      await videoWorker.close();
      console.log('[Queue] Worker fechado');
    }

    if (queueEvents) {
      await queueEvents.close();
      console.log('[Queue] Queue events fechado');
    }

    if (videoQueue) {
      await videoQueue.close();
      console.log('[Queue] Fila fechada');
    }

    if (redis) {
      await redis.quit();
      console.log('[Queue] Redis desconectado');
    }
  } catch (error) {
    console.error('[Queue] Erro ao fechar fila:', error);
  }
}

/**
 * Verifica se Redis está disponível
 */
export async function isRedisAvailable(): Promise<boolean> {
  try {
    const testRedis = new Redis({
      ...redisConfig,
      retryStrategy: () => null,
      lazyConnect: true,
      connectTimeout: 3000,
    });
    
    await testRedis.connect();
    const result = await testRedis.ping();
    await testRedis.quit();
    
    return result === 'PONG';
  } catch (error) {
    console.error('[Redis] Erro ao verificar disponibilidade:', error);
    return false;
  }
}
