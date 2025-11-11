# Fila de Processamento Assíncrona com BullMQ - Guia Completo

## 📋 Visão Geral

A **Dark Clips Platform** agora possui um sistema robusto de fila de processamento assíncrono usando **BullMQ** e **Redis**. Este sistema permite processar vídeos longos em background sem timeout, com monitoramento de progresso em tempo real.

## 🏗️ Arquitetura

```
Frontend (React)
    ↓
tRPC Router (videoQueue.enqueue)
    ↓
BullMQ Queue (Redis)
    ↓
Worker Process
    ├── Python Service (Whisper + FFmpeg)
    └── Mock Data Fallback
    ↓
Job Status (Redis)
    ↓
Frontend (Real-time updates)
```

## 🚀 Instalação e Configuração

### 1. Instalar Redis

**Opção A: Docker (Recomendado)**
```bash
docker run -d -p 6379:6379 --name redis redis:latest
```

**Opção B: Homebrew (macOS)**
```bash
brew install redis
brew services start redis
```

**Opção C: apt (Ubuntu/Debian)**
```bash
sudo apt-get install redis-server
sudo systemctl start redis-server
```

### 2. Verificar Conexão

```bash
redis-cli ping
# Resposta: PONG
```

### 3. Dependências Node.js

As dependências já estão instaladas:
```bash
pnpm add bullmq redis ioredis
```

## 📡 Rotas tRPC Disponíveis

### 1. Enfileirar Vídeo para Processamento

**Rota**: `videoQueue.enqueue`  
**Autenticação**: Requerida  
**Método**: Mutation

```typescript
const result = await trpc.videoQueue.enqueue.mutate({
  videoUrl: "https://www.youtube.com/watch?v=...",
  numberOfClips: 5  // 1-20, padrão: 5
});

// Resposta
{
  success: true,
  jobId: "video-1762879157616-abc123",
  message: "Vídeo enfileirado para processamento"
}
```

### 2. Obter Status de um Job

**Rota**: `videoQueue.getStatus`  
**Autenticação**: Não requerida  
**Método**: Query

```typescript
const status = await trpc.videoQueue.getStatus.query({
  jobId: "video-1762879157616-abc123"
});

// Resposta
{
  success: true,
  data: {
    id: "video-1762879157616-abc123",
    userId: "user-123",
    videoUrl: "https://www.youtube.com/watch?v=...",
    numberOfClips: 5,
    createdAt: "2025-11-04T16:44:00Z",
    status: "processing",  // pending | processing | completed | failed
    progress: 45,  // 0-100
    result: null,  // Preenchido quando completed
    error: null
  }
}
```

### 3. Listar Jobs do Usuário

**Rota**: `videoQueue.listUserJobs`  
**Autenticação**: Requerida  
**Método**: Query

```typescript
const jobs = await trpc.videoQueue.listUserJobs.query({
  limit: 10,    // 1-100, padrão: 10
  offset: 0     // Para paginação
});

// Resposta
{
  success: true,
  data: [
    {
      id: "video-...",
      status: "completed",
      progress: 100,
      result: { clipsGenerated: [...] },
      ...
    }
  ],
  total: 42,
  limit: 10,
  offset: 0
}
```

### 4. Obter Estatísticas da Fila (Admin Only)

**Rota**: `videoQueue.getStats`  
**Autenticação**: Requerida (Admin)  
**Método**: Query

```typescript
const stats = await trpc.videoQueue.getStats.query();

// Resposta
{
  success: true,
  data: {
    active: 2,      // Jobs em processamento
    waiting: 15,    // Jobs aguardando
    completed: 342, // Jobs completados
    failed: 3,      // Jobs que falharam
    total: 362
  }
}
```

### 5. Remover Job (Admin Only)

**Rota**: `videoQueue.removeJob`  
**Autenticação**: Requerida (Admin)  
**Método**: Mutation

```typescript
const result = await trpc.videoQueue.removeJob.mutate({
  jobId: "video-1762879157616-abc123"
});

// Resposta
{
  success: true,
  message: "Job removido com sucesso"
}
```

### 6. Verificar Disponibilidade do Redis

**Rota**: `videoQueue.checkRedis`  
**Autenticação**: Não requerida  
**Método**: Query

```typescript
const status = await trpc.videoQueue.checkRedis.query();

// Resposta
{
  success: true,
  redisAvailable: true
}
```

## 🔧 Configuração Avançada

### Variáveis de Ambiente

```bash
# .env
REDIS_HOST=localhost
REDIS_PORT=6379
```

### Customizar Concorrência

Editar `server/services/videoProcessingQueue.ts`:

```typescript
videoWorker = new Worker('video-processing', processVideoJob, {
  connection: redis,
  concurrency: 2,  // Aumentar para processar mais vídeos simultaneamente
});
```

### Customizar Retenção de Jobs

```typescript
defaultJobOptions: {
  removeOnComplete: {
    age: 3600,  // Manter por 1 hora (em segundos)
  },
  removeOnFail: {
    age: 86400, // Manter por 24 horas
  },
}
```

## 📊 Monitoramento

### Verificar Status em Tempo Real

```bash
# Conectar ao Redis
redis-cli

# Ver chaves de fila
KEYS "bull:video-processing:*"

# Ver jobs ativos
LRANGE "bull:video-processing:active" 0 -1

# Ver jobs completados
LRANGE "bull:video-processing:completed" 0 -1
```

### Dashboard BullMQ (Opcional)

Instalar Bull Dashboard para visualização:

```bash
pnpm add @bull-board/express @bull-board/ui
```

Adicionar ao servidor:

```typescript
import { createBullBoard } from '@bull-board/express';
import { BullAdapter } from '@bull-board/api/bullAdapter';

const { router: bullRouter } = createBullBoard({
  queues: [new BullAdapter(videoQueue)],
  uiConfig: {
    defaultLanguage: 'pt-BR',
  },
});

app.use('/admin/queues', bullRouter);
```

Acessar em: `http://localhost:3000/admin/queues`

## 🔄 Fluxo Completo de Processamento

### 1. Usuário Enfileira Vídeo
```
POST /api/trpc/videoQueue.enqueue
→ jobId: "video-123"
```

### 2. Job Entra na Fila
```
Status: "pending"
Progress: 0%
```

### 3. Worker Inicia Processamento
```
Status: "processing"
Progress: 10% → 50% → 100%
```

### 4. Job Completa
```
Status: "completed"
Progress: 100%
Result: { clipsGenerated: [...] }
```

### 5. Usuário Recupera Resultado
```
GET /api/trpc/videoQueue.getStatus?jobId=video-123
→ data.result.clipsGenerated
```

## ⚠️ Tratamento de Erros

### Job Falha

```typescript
{
  status: "failed",
  error: "Timeout: Python não respondeu em 1800000ms",
  progress: 45
}
```

### Retry Automático

Jobs com falha são automaticamente retentados até 3 vezes com backoff exponencial:
- 1ª tentativa: Imediato
- 2ª tentativa: 2 segundos depois
- 3ª tentativa: 4 segundos depois

### Redis Indisponível

Se Redis não estiver disponível:
1. Sistema detecta automaticamente
2. Fila é desativada
3. Processamento continua síncrono (sem background)
4. Aviso é exibido no console

## 🧪 Testes

### Teste de Enfileiramento

```typescript
// Enfileirar vídeo
const { jobId } = await trpc.videoQueue.enqueue.mutate({
  videoUrl: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  numberOfClips: 3
});

// Verificar status a cada 5 segundos
const interval = setInterval(async () => {
  const status = await trpc.videoQueue.getStatus.query({ jobId });
  console.log(`Progresso: ${status.data.progress}%`);
  
  if (status.data.status === 'completed') {
    clearInterval(interval);
    console.log('Clipes:', status.data.result.clipsGenerated);
  }
}, 5000);
```

### Teste de Carga

```bash
# Enfileirar 10 vídeos simultaneamente
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/trpc/videoQueue.enqueue \
    -H "Content-Type: application/json" \
    -d '{"videoUrl":"https://www.youtube.com/watch?v=jNQXAC9IVRw","numberOfClips":3}'
done

# Verificar estatísticas
curl http://localhost:3000/api/trpc/videoQueue.getStats
```

## 🚀 Deployment em Produção

### 1. Usar Redis Gerenciado

**AWS ElastiCache**
```bash
REDIS_HOST=my-redis.abc123.ng.0001.use1.cache.amazonaws.com
REDIS_PORT=6379
```

**Heroku Redis**
```bash
REDIS_URL=redis://default:password@host:port
```

### 2. Configurar Persistência

```bash
# redis.conf
save 900 1      # Salvar se 1 chave mudou em 900s
save 300 10     # Salvar se 10 chaves mudaram em 300s
save 60 10000   # Salvar se 10000 chaves mudaram em 60s
```

### 3. Monitorar em Produção

```bash
# Ver memória usada
redis-cli INFO memory

# Ver conexões
redis-cli INFO clients

# Ver operações por segundo
redis-cli INFO stats
```

## 📚 Referências

- [BullMQ Documentation](https://docs.bullmq.io/)
- [Redis Documentation](https://redis.io/documentation)
- [ioredis](https://github.com/luin/ioredis)

## 💡 Próximos Passos

1. **Implementar Bull Dashboard** para visualização em tempo real
2. **Adicionar webhooks** para notificações quando jobs completam
3. **Integrar com banco de dados** para persistência de histórico
4. **Implementar rate limiting** por usuário
5. **Adicionar priorização dinâmica** de jobs

---

*Documentação criada em 2025-11-04 por Manus AI*
