import { Express } from 'express';
import { ExpressAdapter } from '@bull-board/express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import type { Queue } from 'bullmq';
import { adminAuthMiddleware } from '../_core/adminAuthMiddleware';

/**
 * Configurar Bull Dashboard para visualização de fila
 */
export function setupBullDashboard(app: Express, videoQueue: Queue | null): void {
  if (!videoQueue) {
    console.log('[Dashboard] Fila não disponível, dashboard desativado');
    return;
  }

  try {
    // Criar adapter Express
    const serverAdapter = new ExpressAdapter();

    // Criar Bull Board
    createBullBoard({
      queues: [new BullMQAdapter(videoQueue)],
      serverAdapter,
      options: {
        uiConfig: {
          boardTitle: 'Dark Clips Platform - Fila de Processamento',
        },
      },
    });

    // Montar dashboard em /admin/queues com proteção de admin
    app.use('/admin/queues', adminAuthMiddleware, serverAdapter.getRouter());

    console.log('[Dashboard] Bull Dashboard disponível em /admin/queues');
  } catch (error) {
    console.error('[Dashboard] Erro ao configurar Bull Dashboard:', error);
  }
}
