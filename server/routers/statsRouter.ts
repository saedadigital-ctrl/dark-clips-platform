import { protectedProcedure, publicProcedure, router } from '../_core/trpc';
import { getDb } from '../db';
import { clips, videos } from '../../drizzle/schema';
import { sql, count, eq } from 'drizzle-orm';

/**
 * Router para estatísticas do dashboard
 */
export const statsRouter = router({
  /**
   * Obter estatísticas gerais do usuário
   */
  overview: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) {
      return {
        totalVideos: 0,
        totalClips: 0,
        processing: 0,
        successRate: 0,
      };
    }

    try {
      // Total de vídeos processados pelo usuário
      const videosResult = await db
        .select({ count: count() })
        .from(videos)
        .where(eq(videos.userId, ctx.user.id));

      // Total de clipes gerados
      const clipsResult = await db
        .select({ count: count() })
        .from(clips)
        .where(eq(clips.userId, ctx.user.id));

      // Clipes em processamento
      const processingResult = await db
        .select({ count: count() })
        .from(clips)
        .where(sql`${clips.userId} = ${ctx.user.id} AND ${clips.processingStatus} = 'processing'`);

      // Taxa de sucesso (clipes completados vs total)
      const completedResult = await db
        .select({ count: count() })
        .from(clips)
        .where(sql`${clips.userId} = ${ctx.user.id} AND ${clips.processingStatus} = 'completed'`);

      const totalVideos = Number(videosResult[0]?.count || 0);
      const totalClips = Number(clipsResult[0]?.count || 0);
      const processing = Number(processingResult[0]?.count || 0);
      const completed = Number(completedResult[0]?.count || 0);

      const successRate = totalClips > 0 ? (completed / totalClips) * 100 : 0;

      return {
        totalVideos,
        totalClips,
        processing,
        successRate: Math.round(successRate),
      };
    } catch (error) {
      console.error('[Stats] Erro ao obter estatísticas:', error);
      return {
        totalVideos: 0,
        totalClips: 0,
        processing: 0,
        successRate: 0,
      };
    }
  }),

  /**
   * Obter estatísticas públicas (para landing page)
   */
  public: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      return {
        totalUsers: 0,
        totalClips: 0,
        totalVideos: 0,
      };
    }

    try {
      // Total de clipes gerados na plataforma
      const clipsResult = await db.select({ count: count() }).from(clips);

      // Total de vídeos processados
      const videosResult = await db.select({ count: count() }).from(videos);

      // Total de usuários únicos
      const usersResult = await db
        .select({ count: sql<number>`COUNT(DISTINCT ${clips.userId})` })
        .from(clips);

      return {
        totalUsers: Number(usersResult[0]?.count || 0),
        totalClips: Number(clipsResult[0]?.count || 0),
        totalVideos: Number(videosResult[0]?.count || 0),
      };
    } catch (error) {
      console.error('[Stats] Erro ao obter estatísticas públicas:', error);
      return {
        totalUsers: 0,
        totalClips: 0,
        totalVideos: 0,
      };
    }
  }),

  /**
   * Obter histórico de clipes por período
   */
  history: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) {
      return [];
    }

    try {
      // Últimos 7 dias de clipes gerados
      const result = await db
        .select({
          date: sql<string>`DATE(${clips.createdAt})`,
          count: count(),
        })
        .from(clips)
        .where(sql`${clips.userId} = ${ctx.user.id} AND ${clips.createdAt} >= DATE_SUB(NOW(), INTERVAL 7 DAY)`)
        .groupBy(sql`DATE(${clips.createdAt})`)
        .orderBy(sql`DATE(${clips.createdAt})`);

      return result.map((r: any) => ({
        date: r.date,
        count: Number(r.count),
      }));
    } catch (error) {
      console.error('[Stats] Erro ao obter histórico:', error);
      return [];
    }
  }),
});
