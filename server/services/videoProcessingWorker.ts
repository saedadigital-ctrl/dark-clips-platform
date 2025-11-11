/**
 * videoProcessingWorker.ts
 * 
 * Worker BullMQ para processar vídeos em background usando Python real.
 */

import { Worker, Job } from 'bullmq';
import { processVideoWithPython } from './pythonExecutor';
import { notifyOwner } from '../_core/notification';

export interface VideoProcessingJobData {
  userId: number;
  videoUrl: string;
  numberOfClips?: number;
  jobId: string;
}

export interface VideoProcessingResult {
  success: boolean;
  videoId: string;
  videoTitle: string;
  videoDuration: number;
  clipsGenerated: Array<{
    clipId: string;
    title: string;
    start: number;
    end: number;
    duration: number;
    score: number;
    patterns: string[];
    recommendations: string[];
  }>;
  processingTime: number;
  error?: string;
}

/**
 * Criar worker BullMQ para processar vídeos
 */
export function createVideoProcessingWorker() {
  const worker = new Worker<VideoProcessingJobData, VideoProcessingResult>(
    'video-processing',
    async (job: Job<VideoProcessingJobData>) => {
      console.log(`\n[Worker] Iniciando processamento do job ${job.id}`);
      console.log(`[Worker] URL: ${job.data.videoUrl}`);
      console.log(`[Worker] User ID: ${job.data.userId}`);

      const startTime = Date.now();

      try {
        // Atualizar progresso: Download iniciado
        await job.updateProgress(10);
        console.log('[Worker] 10% - Download iniciado');

        // Processar vídeo com Python
        const result = await processVideoWithPython(
          job.data.videoUrl,
          job.data.numberOfClips || 5
        );

        if (!result.success || !result.data) {
          throw new Error(result.error || 'Erro desconhecido no processamento');
        }

        // Atualizar progresso: Processamento concluído
        await job.updateProgress(90);
        console.log('[Worker] 90% - Processamento Python concluído');

        const pythonData = result.data;
        const processingTime = Date.now() - startTime;

        // Formatar resultado
        const formattedResult: VideoProcessingResult = {
          success: true,
          videoId: pythonData.video_id || `video_${Date.now()}`,
          videoTitle: pythonData.video_title || 'Vídeo sem título',
          videoDuration: pythonData.video_duration || 0,
          clipsGenerated: (pythonData.clips || []).map((clip: any, index: number) => ({
            clipId: `clip_${Date.now()}_${index}`,
            title: clip.title || `Clipe ${index + 1}`,
            start: clip.start || 0,
            end: clip.end || 0,
            duration: clip.duration || 0,
            score: clip.score || 0,
            patterns: clip.patterns || [],
            recommendations: clip.recommendations || [],
          })),
          processingTime,
        };

        // Atualizar progresso: Finalizado
        await job.updateProgress(100);
        console.log(`[Worker] 100% - Concluído em ${processingTime}ms`);
        console.log(`[Worker] Clipes gerados: ${formattedResult.clipsGenerated.length}`);

        // Notificar owner
        try {
          await notifyOwner({
            title: '✅ Vídeo processado com sucesso',
            content: `${formattedResult.clipsGenerated.length} clipes gerados em ${Math.round(processingTime / 1000)}s\nVídeo: ${formattedResult.videoTitle}`,
          });
        } catch (notifyError) {
          console.warn('[Worker] Erro ao notificar owner:', notifyError);
        }

        return formattedResult;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[Worker] Erro no processamento:', errorMessage);

        // Notificar owner sobre erro
        try {
          await notifyOwner({
            title: '❌ Erro no processamento de vídeo',
            content: `Erro: ${errorMessage}\nURL: ${job.data.videoUrl}`,
          });
        } catch (notifyError) {
          console.warn('[Worker] Erro ao notificar owner:', notifyError);
        }

        throw error;
      }
    },
    {
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
      concurrency: 2, // Processar 2 vídeos simultaneamente
      limiter: {
        max: 10, // Máximo 10 jobs
        duration: 60000, // Por minuto
      },
    }
  );

  // Event handlers
  worker.on('completed', (job) => {
    console.log(`[Worker] ✅ Job ${job.id} concluído com sucesso`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[Worker] ❌ Job ${job?.id} falhou:`, err.message);
  });

  worker.on('error', (err) => {
    console.error('[Worker] Erro no worker:', err);
  });

  console.log('[Worker] Worker BullMQ iniciado e aguardando jobs...');

  return worker;
}
