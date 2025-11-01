/**
 * processingQueue.ts
 * 
 * Sistema de fila de processamento assíncrono para vídeos.
 * Usa Bull Queue para gerenciar jobs de processamento.
 * 
 * Benefícios:
 * - Processamento em background
 * - Retry automático em caso de falha
 * - Persistência de estado
 * - Escalabilidade horizontal
 * - Monitoramento de progresso
 */

export interface ProcessingJob {
  id: string;
  userId: number;
  videoUrl: string;
  status: "pending" | "processing" | "completed" | "failed";
  progress: number; // 0-100
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  result?: {
    videoId: string;
    clipsCount: number;
    processingTime: number;
  };
}

export interface QueueConfig {
  maxRetries: number;
  retryDelay: number; // ms
  timeout: number; // ms
  concurrency: number;
}

const DEFAULT_CONFIG: QueueConfig = {
  maxRetries: 3,
  retryDelay: 5000, // 5 segundos
  timeout: 30 * 60 * 1000, // 30 minutos
  concurrency: 2, // Processar 2 vídeos simultaneamente
};

/**
 * Simulação de fila (em produção, usar Bull Queue com Redis)
 */
class ProcessingQueueSimulator {
  private jobs: Map<string, ProcessingJob> = new Map();
  private config: QueueConfig;
  private processing: Set<string> = new Set();

  constructor(config: Partial<QueueConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Adicionar job à fila
   */
  async addJob(
    userId: number,
    videoUrl: string
  ): Promise<ProcessingJob> {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    const job: ProcessingJob = {
      id: jobId,
      userId,
      videoUrl,
      status: "pending",
      progress: 0,
      createdAt: new Date(),
    };

    this.jobs.set(jobId, job);
    
    // Iniciar processamento se há capacidade
    this.processNext();

    return job;
  }

  /**
   * Obter status de um job
   */
  getJob(jobId: string): ProcessingJob | undefined {
    return this.jobs.get(jobId);
  }

  /**
   * Listar jobs de um usuário
   */
  getUserJobs(userId: number): ProcessingJob[] {
    return Array.from(this.jobs.values()).filter(j => j.userId === userId);
  }

  /**
   * Processar próximo job na fila
   */
  private async processNext() {
    // Se já está processando o máximo, aguardar
    if (this.processing.size >= this.config.concurrency) {
      return;
    }

    // Encontrar próximo job pendente
    const pendingJob = Array.from(this.jobs.values()).find(
      j => j.status === "pending" && !this.processing.has(j.id)
    );

    if (!pendingJob) {
      return;
    }

    // Marcar como processando
    this.processing.add(pendingJob.id);
    pendingJob.status = "processing";
    pendingJob.startedAt = new Date();

    try {
      // Simular processamento
      await this.simulateProcessing(pendingJob);

      // Marcar como concluído
      pendingJob.status = "completed";
      pendingJob.completedAt = new Date();
      pendingJob.progress = 100;
    } catch (error) {
      pendingJob.status = "failed";
      pendingJob.error = error instanceof Error ? error.message : String(error);
      pendingJob.completedAt = new Date();
    } finally {
      this.processing.delete(pendingJob.id);
      
      // Processar próximo
      this.processNext();
    }
  }

  /**
   * Simular processamento de vídeo
   */
  private async simulateProcessing(job: ProcessingJob): Promise<void> {
    const startTime = Date.now();
    const steps = [
      { name: "Download", progress: 20 },
      { name: "Transcrição", progress: 50 },
      { name: "Análise", progress: 75 },
      { name: "Corte", progress: 90 },
      { name: "Salvamento", progress: 100 },
    ];

    for (const step of steps) {
      // Simular delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      job.progress = step.progress;
      console.log(`[Queue] ${job.id}: ${step.name} (${step.progress}%)`);
    }

    const processingTime = Date.now() - startTime;

    job.result = {
      videoId: `video_${Date.now()}`,
      clipsCount: 5,
      processingTime,
    };
  }

  /**
   * Obter estatísticas da fila
   */
  getStats() {
    const jobs = Array.from(this.jobs.values());
    
    return {
      total: jobs.length,
      pending: jobs.filter(j => j.status === "pending").length,
      processing: jobs.filter(j => j.status === "processing").length,
      completed: jobs.filter(j => j.status === "completed").length,
      failed: jobs.filter(j => j.status === "failed").length,
      averageProcessingTime: jobs
        .filter(j => j.result)
        .reduce((sum, j) => sum + (j.result?.processingTime || 0), 0) / 
        jobs.filter(j => j.result).length || 0,
    };
  }

  /**
   * Limpar jobs antigos
   */
  cleanup(maxAgeMs: number = 24 * 60 * 60 * 1000) {
    const now = Date.now();
    const toDelete: string[] = [];

    this.jobs.forEach((job, jobId) => {
      const age = now - job.createdAt.getTime();
      if (age > maxAgeMs && (job.status === "completed" || job.status === "failed")) {
        toDelete.push(jobId);
      }
    });

    toDelete.forEach(jobId => this.jobs.delete(jobId));
    
    return toDelete.length;
  }
}

// Instância global da fila
let queueInstance: ProcessingQueueSimulator | null = null;

/**
 * Obter instância da fila
 */
export function getQueue(config?: Partial<QueueConfig>): ProcessingQueueSimulator {
  if (!queueInstance) {
    queueInstance = new ProcessingQueueSimulator(config);
  }
  return queueInstance;
}

/**
 * Adicionar vídeo à fila de processamento
 */
export async function enqueueVideoProcessing(
  userId: number,
  videoUrl: string
): Promise<ProcessingJob> {
  const queue = getQueue();
  return queue.addJob(userId, videoUrl);
}

/**
 * Obter status de um job
 */
export function getJobStatus(jobId: string): ProcessingJob | undefined {
  const queue = getQueue();
  return queue.getJob(jobId);
}

/**
 * Listar jobs de um usuário
 */
export function getUserProcessingJobs(userId: number): ProcessingJob[] {
  const queue = getQueue();
  return queue.getUserJobs(userId);
}

/**
 * Obter estatísticas da fila
 */
export function getQueueStats() {
  const queue = getQueue();
  return queue.getStats();
}

/**
 * Limpar jobs antigos
 */
export function cleanupOldJobs(maxAgeMs?: number): number {
  const queue = getQueue();
  return queue.cleanup(maxAgeMs);
}

/**
 * Integração com tRPC para monitoramento em tempo real
 */
export function createQueueRouter() {
  return {
    /**
     * Enfileirar vídeo para processamento
     */
    enqueue: async (userId: number, videoUrl: string) => {
      const job = await enqueueVideoProcessing(userId, videoUrl);
      return {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
      };
    },

    /**
     * Obter status de um job
     */
    getStatus: (jobId: string) => {
      const job = getJobStatus(jobId);
      if (!job) {
        return {
          error: "Job não encontrado",
        };
      }
      return {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        error: job.error,
        result: job.result,
      };
    },

    /**
     * Listar jobs do usuário
     */
    listJobs: (userId: number) => {
      const jobs = getUserProcessingJobs(userId);
      return jobs.map(job => ({
        jobId: job.id,
        videoUrl: job.videoUrl,
        status: job.status,
        progress: job.progress,
        createdAt: job.createdAt,
        completedAt: job.completedAt,
        error: job.error,
      }));
    },

    /**
     * Obter estatísticas da fila
     */
    getStats: () => {
      return getQueueStats();
    },
  };
}
