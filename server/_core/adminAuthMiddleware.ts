import { Request, Response, NextFunction } from 'express';
import { createContext } from './context';

/**
 * Middleware que verifica se o usuário é um administrador
 * Retorna 401 se não autenticado, 403 se não é admin
 */
export async function adminAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Obter contexto do usuário
    const ctx = await createContext({
      req,
      res,
      info: { path: '', type: 'query' },
    } as any);

    // Verificar se usuário está autenticado
    if (!ctx?.user) {
      res.status(401).json({
        error: 'Não autenticado',
        message: 'Você precisa estar logado para acessar esta página',
      });
      return;
    }

    // Verificar se usuário é admin
    if (ctx.user.role !== 'admin') {
      res.status(403).json({
        error: 'Acesso negado',
        message: 'Apenas administradores podem acessar o Bull Dashboard',
      });
      return;
    }

    // Usuário é admin, continuar
    next();
  } catch (error) {
    console.error('[AdminAuth] Erro ao verificar autenticação:', error);
    res.status(500).json({
      error: 'Erro interno do servidor',
      message: 'Erro ao verificar permissões de acesso',
    });
  }
}

/**
 * Middleware alternativo que apenas verifica se há sessão
 * Útil como primeira camada de proteção
 */
export function requireSession(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    // Verificar se há sessão de usuário no cookie
    const sessionCookie = (req.cookies as any)['manus-session'];

    if (!sessionCookie) {
      res.status(401).json({
        error: 'Não autenticado',
        message: 'Sessão expirada. Faça login novamente.',
      });
      return;
    }

    next();
  } catch (error) {
    console.error('[RequireSession] Erro:', error);
    res.status(500).json({
      error: 'Erro interno do servidor',
    });
  }
}
