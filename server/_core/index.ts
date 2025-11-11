import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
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
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  
  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);
  
  // REST endpoint para processamento de videos - COM PYTHON REAL
  app.post('/api/test/process-video', async (req, res) => {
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
