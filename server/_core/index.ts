import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { processMockVideo } from "../services/mockVideoProcessor";
import { processVideoWithFallback } from "../services/pythonExecutor";
import { setupQueue } from "../initQueue";
import { setupBullDashboard } from "../services/bullDashboard";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  // Inicializar fila de processamento
  await setupQueue();
  
  const app = express();
  const server = createServer(app);
  
  // ===== SECURITY: Helmet para headers de segurança =====
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"], // Necessário para Vite
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "https://api.manus.im"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        fontSrc: ["'self'", "https:"],
      },
    },
    hsts: {
      maxAge: 31536000, // 1 ano
      includeSubDomains: true,
      preload: true,
    },
    noSniff: true,
    xssFilter: true,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    frameguard: { action: "deny" },
  }));
  
  // ===== SECURITY: Rate Limiting =====
  // Rate limiter geral (15 min, 100 req por IP)
  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // 100 requisições
    message: "Muitas requisições, tente novamente mais tarde",
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Não limitar health checks
      return req.path === "/health" || req.path === "/ping";
    },
  });
  
  // Rate limiter para login (15 min, 5 tentativas)
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Muitas tentativas de login, tente novamente em 15 minutos",
    skipSuccessfulRequests: true,
    keyGenerator: (req) => req.ip || "unknown",
  });
  
  // Rate limiter para processamento de vídeos (1 hora, 10 vídeos por usuário)
  const videoProcessingLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 10,
    message: "Limite de processamento de vídeos atingido. Tente novamente em 1 hora",
    keyGenerator: (req) => {
      // Usar ID do usuário se autenticado, senão IP
      return (req as any).user?.id ? String((req as any).user.id) : req.ip || "unknown";
    },
  });
  
  // Aplicar rate limiting geral
  app.use("/api/", generalLimiter);
  
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  
  // OAuth callback under /api/oauth/callback (com rate limiting de login)
  registerOAuthRoutes(app);
  app.post("/api/oauth/callback", loginLimiter);
  
  // REST endpoint para processamento de videos - COM PYTHON REAL (com rate limiting)
  app.post('/api/test/process-video', videoProcessingLimiter, async (req, res) => {
    try {
      const { url, numberOfClips = 5, useMock = false } = req.body;
      
      if (!url) {
        return res.status(400).json({ error: 'URL eh obrigatoria' });
      }
      
      console.log('[Endpoint] Processando video:', url);
      console.log('[Endpoint] Usar mock:', useMock);
      
      // Se forcar mock, usar mock data
      if (useMock) {
        console.log('[Endpoint] Usando mock data conforme solicitado');
        const result = await processMockVideo(url, numberOfClips);
        return res.json({
          success: true,
          data: result,
          source: 'mock'
        });
      }
      
      // Tentar usar Python real com fallback para mock
      const result = await processVideoWithFallback(
        url,
        numberOfClips,
        () => processMockVideo(url, numberOfClips)
      );
      
      res.json({
        success: true,
        data: result,
        source: result.source || 'python'
      });
    } catch (error) {
      console.error('[Endpoint] Erro ao processar video:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  });
  
  // Setup Bull Dashboard com proteção de admin
  setupBullDashboard(app, null);
  
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
