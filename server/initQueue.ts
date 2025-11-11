import { initializeQueue, isRedisAvailable } from './services/videoProcessingQueue';

/**
 * Inicializa a fila de processamento ao iniciar o servidor
 */
export async function setupQueue(): Promise<void> {
  try {
    // Verificar se Redis está disponível
    const redisAvailable = await isRedisAvailable();

    if (!redisAvailable) {
      console.warn('[Queue] Redis não está disponível. Fila desativada.');
      console.warn('[Queue] Para ativar, instale Redis: docker run -d -p 6379:6379 redis:latest');
      return;
    }

    // Inicializar fila
    await initializeQueue();
    console.log('[Queue] Fila de processamento inicializada com sucesso');
  } catch (error) {
    console.error('[Queue] Erro ao inicializar fila:', error);
    console.warn('[Queue] Sistema funcionará sem fila assíncrona');
  }
}
