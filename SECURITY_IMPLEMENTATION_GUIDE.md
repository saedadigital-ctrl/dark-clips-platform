# Guia de Implementação de Segurança - Passo a Passo
## Dark Clips Platform

**Tempo Total Estimado:** 19 horas  
**Prazo Recomendado:** 4 semanas  
**Dificuldade:** Média

---

## 📋 Índice

1. [Fase 1: Correções Críticas (3 horas)](#fase-1-correções-críticas)
2. [Fase 2: Proteções Essenciais (5 horas)](#fase-2-proteções-essenciais)
3. [Fase 3: Melhorias de Validação (8 horas)](#fase-3-melhorias-de-validação)
4. [Fase 4: Testes e Validação (3 horas)](#fase-4-testes-e-validação)

---

## 🔴 Fase 1: Correções Críticas (3 horas)

### Tarefa 1.1: Corrigir SSRF em videoQueueRouter

**Arquivo:** `server/routers/videoQueueRouter.ts`  
**Tempo:** 1 hora

#### Passo 1: Adicionar Funções de Validação

Adicione no início do arquivo, após os imports:

```typescript
// Funções de validação de SSRF
const isPrivateIP = (hostname: string): boolean => {
  // Padrões de IPs privados
  const privateIPPatterns = [
    /^127\./, // 127.0.0.0/8 (localhost)
    /^192\.168\./, // 192.168.0.0/16
    /^10\./, // 10.0.0.0/8
    /^172\.(1[6-9]|2[0-9]|3[01])\./, // 172.16.0.0/12
    /^169\.254\./, // 169.254.0.0/16 (link-local)
    /^::1/, // IPv6 localhost
    /^fc00:|^fd00:/, // IPv6 private
  ];
  
  return privateIPPatterns.some(pattern => pattern.test(hostname));
};

const isAllowedVideoProvider = (hostname: string): boolean => {
  // Apenas plataformas de vídeo permitidas
  const allowedDomains = [
    'youtube.com',
    'youtu.be',
    'vimeo.com',
    'instagram.com',
    'tiktok.com',
    'rumble.com',
    'dailymotion.com',
  ];
  
  return allowedDomains.some(domain => hostname.includes(domain));
};

// Schema de validação de URL
const videoUrlSchema = z.string()
  .url('URL inválida')
  .refine(
    (url) => {
      try {
        const { hostname } = new URL(url);
        
        // Rejeitar IPs privados
        if (isPrivateIP(hostname)) {
          return false;
        }
        
        // Apenas permitir plataformas de vídeo conhecidas
        if (!isAllowedVideoProvider(hostname)) {
          return false;
        }
        
        return true;
      } catch {
        return false;
      }
    },
    { 
      message: 'URL deve ser de YouTube, Vimeo, Instagram, TikTok, Rumble ou Dailymotion' 
    }
  );
```

#### Passo 2: Atualizar Schema de Validação

Encontre a definição do router `enqueue` e atualize:

```typescript
// ❌ ANTES
enqueue: protectedProcedure
  .input(
    z.object({
      videoUrl: z.string().url('URL inválida'),
      numberOfClips: z.number().int().min(1).max(20).default(5),
    })
  )

// ✅ DEPOIS
enqueue: protectedProcedure
  .input(
    z.object({
      videoUrl: videoUrlSchema, // Usar schema com validação SSRF
      numberOfClips: z.number().int().min(1).max(20).default(5),
    })
  )
```

#### Passo 3: Testar

```bash
# Iniciar servidor
npm run dev

# Em outro terminal, testar com localhost (deve falhar)
curl -X POST http://localhost:3000/api/trpc/videoQueue.enqueue \
  -H "Content-Type: application/json" \
  -d '{"videoUrl":"http://localhost:8080/admin","numberOfClips":5}'

# Resposta esperada:
# {"error":{"code":"BAD_REQUEST","message":"URL deve ser de YouTube, Vimeo..."}}

# Testar com YouTube (deve funcionar)
curl -X POST http://localhost:3000/api/trpc/videoQueue.enqueue \
  -H "Content-Type: application/json" \
  -d '{"videoUrl":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","numberOfClips":5}'
```

---

### Tarefa 1.2: Corrigir SSRF em webhookRouter

**Arquivo:** `server/routers/webhookRouter.ts`  
**Tempo:** 1 hora

#### Passo 1: Adicionar Funções de Validação

Adicione no início do arquivo:

```typescript
// Validação de domínio público
const isPublicDomain = (hostname: string): boolean => {
  // Rejeitar IPs privados
  const privateIPPatterns = [
    /^127\./, // localhost
    /^192\.168\./, // private
    /^10\./, // private
    /^172\.(1[6-9]|2[0-9]|3[01])\./, // private
    /^169\.254\./, // link-local
    /^::1/, // IPv6 localhost
    /^fc00:|^fd00:/, // IPv6 private
  ];
  
  if (privateIPPatterns.some(pattern => pattern.test(hostname))) {
    return false;
  }
  
  // Rejeitar localhost
  if (hostname === 'localhost' || hostname === '::1') {
    return false;
  }
  
  return true;
};

// Schema de validação de webhook URL
const webhookUrlSchema = z.string()
  .url('URL inválida')
  .refine(
    (url) => {
      try {
        const { hostname } = new URL(url);
        return isPublicDomain(hostname);
      } catch {
        return false;
      }
    },
    { message: 'URL deve ser acessível publicamente' }
  );
```

#### Passo 2: Atualizar Schema de Validação

Encontre o router `create` e atualize:

```typescript
// ❌ ANTES
create: protectedProcedure
  .input(
    z.object({
      url: z.string().url('URL inválida'),
      events: z.array(z.string()),
    })
  )

// ✅ DEPOIS
create: protectedProcedure
  .input(
    z.object({
      url: webhookUrlSchema, // Usar schema com validação
      events: z.array(z.string()),
    })
  )
  .mutation(async ({ input, ctx }) => {
    // Adicionar verificação de conectividade
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(input.url, {
        method: 'HEAD',
        signal: controller.signal,
      });
      
      clearTimeout(timeout);
      
      if (!response.ok && response.status !== 405) {
        // 405 é OK (Method Not Allowed para HEAD)
        throw new Error(`Status ${response.status}`);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Não foi possível conectar à URL do webhook. Verifique se está acessível.',
      });
    }
    
    // Salvar webhook (resto do código)
    return await saveWebhook({
      userId: ctx.user.id,
      url: input.url,
      events: input.events,
    });
  })
```

#### Passo 3: Testar

```bash
# Testar com localhost (deve falhar)
curl -X POST http://localhost:3000/api/trpc/webhook.create \
  -H "Content-Type: application/json" \
  -d '{"url":"http://localhost:8080/admin","events":["completed"]}'

# Resposta esperada:
# {"error":{"code":"BAD_REQUEST","message":"URL deve ser acessível publicamente"}}

# Testar com URL pública (deve funcionar)
curl -X POST http://localhost:3000/api/trpc/webhook.create \
  -H "Content-Type: application/json" \
  -d '{"url":"https://webhook.site/unique-id","events":["completed"]}'
```

---

### Tarefa 1.3: Validar Correções

**Tempo:** 1 hora

```bash
# Verificar que não há erros de compilação
npm run check

# Executar servidor
npm run dev

# Em outro terminal, executar testes
npm run test:ssrf

# Verificar logs para confirmar que URLs são rejeitadas
```

---

## 🟠 Fase 2: Proteções Essenciais (5 horas)

### Tarefa 2.1: Instalar e Configurar Helmet

**Arquivo:** `server/_core/index.ts`  
**Tempo:** 1 hora

#### Passo 1: Instalar Helmet

```bash
npm install helmet
```

#### Passo 2: Importar e Configurar

Abra `server/_core/index.ts` e adicione após os imports:

```typescript
import helmet from 'helmet';
```

#### Passo 3: Aplicar Helmet

Encontre onde o Express app é criado e adicione (após `const app = express()`):

```typescript
const app = express();

// Aplicar helmet com configurações de segurança
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // Necessário para Vite
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://api.manus.im'],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      fontSrc: ["'self'", 'https:'],
    },
  },
  hsts: {
    maxAge: 31536000, // 1 ano
    includeSubDomains: true,
    preload: true,
  },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  frameguard: { action: 'deny' },
}));

// Resto do código...
```

#### Passo 4: Testar Headers

```bash
# Verificar headers de segurança
curl -I http://localhost:3000/

# Verificar presença de:
# X-Content-Type-Options: nosniff
# X-Frame-Options: DENY
# X-XSS-Protection: 1; mode=block
# Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
# Content-Security-Policy: ...
```

---

### Tarefa 2.2: Instalar e Configurar Rate Limiting

**Arquivo:** `server/_core/index.ts`  
**Tempo:** 1.5 horas

#### Passo 1: Instalar Express Rate Limit

```bash
npm install express-rate-limit
```

#### Passo 2: Importar e Configurar

Adicione ao início de `server/_core/index.ts`:

```typescript
import rateLimit from 'express-rate-limit';
```

#### Passo 3: Criar Limiters

Adicione após o helmet, ainda em `server/_core/index.ts`:

```typescript
// Rate limiter geral (15 min, 100 req por IP)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // 100 requisições
  message: 'Muitas requisições, tente novamente mais tarde',
  standardHeaders: true, // Retorna info em `RateLimit-*` headers
  legacyHeaders: false, // Desabilita `X-RateLimit-*` headers
  skip: (req) => {
    // Não limitar health checks
    return req.path === '/health' || req.path === '/ping';
  },
});

// Rate limiter para login (15 min, 5 tentativas)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Muitas tentativas de login, tente novamente em 15 minutos',
  skipSuccessfulRequests: true, // Não contar requisições bem-sucedidas
  keyGenerator: (req) => req.ip || 'unknown',
});

// Rate limiter para processamento de vídeos (1 hora, 10 vídeos por usuário)
const videoProcessingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10,
  message: 'Limite de processamento de vídeos atingido. Tente novamente em 1 hora',
  keyGenerator: (req) => {
    // Usar ID do usuário se autenticado, senão IP
    return req.user?.id ? String(req.user.id) : req.ip || 'unknown';
  },
});

// Rate limiter para webhooks (1 hora, 50 requisições)
const webhookLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50,
  message: 'Limite de requisições de webhooks atingido',
});
```

#### Passo 4: Aplicar Limiters

Encontre onde as rotas são registradas e adicione:

```typescript
// Aplicar rate limiting geral
app.use('/api/', generalLimiter);

// Aplicar rate limiting específico para login
app.post('/api/oauth/callback', loginLimiter);

// Aplicar rate limiting para processamento de vídeos
app.post('/api/trpc/videoQueue.enqueue', videoProcessingLimiter);

// Aplicar rate limiting para webhooks
app.post('/api/trpc/webhook.create', webhookLimiter);
```

#### Passo 5: Testar

```bash
# Testar rate limiting com múltiplas requisições
for i in {1..110}; do
  echo "Requisição $i:"
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/trpc/auth.me
  sleep 0.1
done

# Esperado: 200 OK para primeiras 100, depois 429 Too Many Requests
```

---

### Tarefa 2.3: Corrigir CSRF

**Arquivo:** `server/_core/cookies.ts`  
**Tempo:** 30 minutos

#### Passo 1: Atualizar Configuração

Abra `server/_core/cookies.ts` e altere:

```typescript
// ❌ ANTES
return {
  httpOnly: true,
  path: "/",
  sameSite: "none", // ❌ Perigoso
  secure: isSecureRequest(req),
};

// ✅ DEPOIS
return {
  httpOnly: true,
  path: "/",
  sameSite: "strict", // ✅ Melhor proteção
  secure: isSecureRequest(req),
};

// OU se precisar de cross-site navigation
// sameSite: "lax", // ✅ Bom balanço
```

#### Passo 2: Testar

```bash
# Limpar cookies do navegador
# Fazer login novamente
# Verificar que login funciona corretamente
```

---

## 🟡 Fase 3: Melhorias de Validação (8 horas)

### Tarefa 3.1: Criar Sistema de Logging Seguro

**Arquivo:** `server/_core/logger.ts` (novo)  
**Tempo:** 2 horas

#### Passo 1: Criar Arquivo de Logger

Crie `server/_core/logger.ts`:

```typescript
import winston from 'winston';

// Função para sanitizar URLs
export const sanitizeUrl = (url: string): string => {
  try {
    const parsed = new URL(url);
    // Remover query parameters e fragmentos
    return `${parsed.protocol}//${parsed.hostname}${parsed.pathname}`;
  } catch {
    return '[URL inválida]';
  }
};

// Função para sanitizar dados sensíveis
export const sanitizeData = (data: any): any => {
  if (!data) return data;
  
  const sanitized = { ...data };
  
  // Sanitizar URLs
  if (sanitized.url) {
    sanitized.url = sanitizeUrl(sanitized.url);
  }
  if (sanitized.videoUrl) {
    sanitized.videoUrl = sanitizeUrl(sanitized.videoUrl);
  }
  if (sanitized.webhookUrl) {
    sanitized.webhookUrl = sanitizeUrl(sanitized.webhookUrl);
  }
  
  // Remover tokens e senhas
  if (sanitized.token) {
    sanitized.token = '[REDACTED]';
  }
  if (sanitized.password) {
    sanitized.password = '[REDACTED]';
  }
  if (sanitized.apiKey) {
    sanitized.apiKey = '[REDACTED]';
  }
  
  return sanitized;
};

// Criar logger
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'dark-clips' },
  transports: [
    // Escrever erros em arquivo separado
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error' 
    }),
    // Escrever todos os logs em arquivo
    new winston.transports.File({ 
      filename: 'logs/combined.log' 
    }),
  ],
});

// Adicionar console em desenvolvimento
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    ),
  }));
}

// Exportar funções de log
export const log = {
  info: (message: string, data?: any) => {
    logger.info(message, { data: sanitizeData(data) });
  },
  
  error: (message: string, error?: any) => {
    logger.error(message, { error: sanitizeData(error) });
  },
  
  warn: (message: string, data?: any) => {
    logger.warn(message, { data: sanitizeData(data) });
  },
  
  debug: (message: string, data?: any) => {
    if (process.env.NODE_ENV === 'development') {
      logger.debug(message, { data: sanitizeData(data) });
    }
  },
};
```

#### Passo 2: Instalar Winston

```bash
npm install winston
```

#### Passo 3: Substituir console.log em Todo o Código

Encontre todos os `console.log`, `console.error`, etc e substitua:

```typescript
// ❌ ANTES
console.log('Processando URL:', url);
console.error('Erro ao processar:', error);

// ✅ DEPOIS
import { log } from './logger';
log.info('Processando vídeo', { url });
log.error('Erro ao processar', error);
```

---

### Tarefa 3.2: Melhorar Validação de Entrada

**Arquivo:** `server/routers.ts`  
**Tempo:** 2 horas

#### Passo 1: Atualizar Schemas

```typescript
// ❌ ANTES
video: router({
  upload: protectedProcedure
    .input(z.object({
      title: z.string().min(1),
      description: z.string().optional(),
      sourceUrl: z.string().optional(),
      s3Key: z.string(),
      s3Url: z.string(),
      duration: z.number().optional(),
    }))
}),

// ✅ DEPOIS
video: router({
  upload: protectedProcedure
    .input(z.object({
      title: z.string()
        .min(1, 'Título é obrigatório')
        .max(255, 'Título não pode ter mais de 255 caracteres')
        .trim(),
      description: z.string()
        .max(2000, 'Descrição não pode ter mais de 2000 caracteres')
        .trim()
        .optional(),
      sourceUrl: z.string()
        .url('URL inválida')
        .optional(),
      s3Key: z.string()
        .refine(
          (key) => /\.(mp4|webm|mov)$/i.test(key),
          { message: 'Apenas vídeos MP4, WebM ou MOV são permitidos' }
        ),
      s3Url: z.string().url('URL S3 inválida'),
      duration: z.number()
        .positive('Duração deve ser positiva')
        .max(86400, 'Vídeo não pode ter mais de 24 horas')
        .optional(),
    }))
}),
```

#### Passo 2: Testar Validação

```bash
# Testar com título vazio (deve falhar)
curl -X POST http://localhost:3000/api/trpc/video.upload \
  -H "Content-Type: application/json" \
  -d '{"title":"","s3Key":"video.mp4","s3Url":"https://..."}'

# Testar com título muito longo (deve falhar)
curl -X POST http://localhost:3000/api/trpc/video.upload \
  -H "Content-Type: application/json" \
  -d '{"title":"'$(printf 'a%.0s' {1..300})'","s3Key":"video.mp4","s3Url":"https://..."}'

# Testar com arquivo inválido (deve falhar)
curl -X POST http://localhost:3000/api/trpc/video.upload \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","s3Key":"video.txt","s3Url":"https://..."}'
```

---

### Tarefa 3.3: Proteger Endpoints Públicos

**Arquivo:** `server/routers/videoQueueRouter.ts`  
**Tempo:** 2 horas

#### Passo 1: Converter para Protegido

```typescript
// ❌ ANTES (Público)
getStatus: publicProcedure
  .input(z.object({ jobId: z.string() }))
  .query(async ({ input }) => {
    const status = await getJobStatus(input.jobId);
    return { success: true, data: status };
  }),

// ✅ DEPOIS (Protegido com verificação de ownership)
getStatus: protectedProcedure
  .input(z.object({ jobId: z.string() }))
  .query(async ({ input, ctx }) => {
    const job = await getJobStatus(input.jobId);
    
    if (!job) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Job não encontrado',
      });
    }
    
    // Verificar se o job pertence ao usuário ou se é admin
    if (job.userId !== ctx.user.id && ctx.user.role !== 'admin') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Você não tem permissão para acessar este job',
      });
    }
    
    return { success: true, data: job };
  }),
```

#### Passo 2: Testar Acesso

```bash
# Testar acesso sem autenticação (deve falhar com 401)
curl -X POST http://localhost:3000/api/trpc/videoQueue.getStatus \
  -H "Content-Type: application/json" \
  -d '{"jobId":"123"}'

# Testar acesso com usuário diferente (deve falhar com 403)
# (Requer setup de múltiplos usuários para testar)
```

---

### Tarefa 3.4: Adicionar Validação de Conectividade

**Arquivo:** `server/routers/webhookRouter.ts`  
**Tempo:** 2 horas

Já foi feito na Tarefa 1.2, mas aqui está o código completo:

```typescript
create: protectedProcedure
  .input(
    z.object({
      url: webhookUrlSchema,
      events: z.array(z.string()),
    })
  )
  .mutation(async ({ input, ctx }) => {
    // Verificar conectividade
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(input.url, {
        method: 'HEAD',
        signal: controller.signal,
      });
      
      clearTimeout(timeout);
      
      // Aceitar 200-299 ou 405 (Method Not Allowed é OK)
      if (response.status >= 300 && response.status !== 405) {
        throw new Error(`Status ${response.status}`);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Não foi possível conectar à URL do webhook. Verifique se está acessível.',
      });
    }
    
    // Salvar webhook
    return await saveWebhook({
      userId: ctx.user.id,
      url: input.url,
      events: input.events,
    });
  })
```

---

## 🟢 Fase 4: Testes e Validação (3 horas)

### Tarefa 4.1: Executar Testes de Segurança

**Tempo:** 1 hora

#### Teste 1: SSRF

```bash
# Script de teste
cat > test-ssrf.sh << 'EOF'
#!/bin/bash

echo "🔴 Teste 1: SSRF em Vídeos"
RESPONSE=$(curl -s -X POST http://localhost:3000/api/trpc/videoQueue.enqueue \
  -H "Content-Type: application/json" \
  -d '{"videoUrl":"http://localhost:8080/admin","numberOfClips":5}')

if echo "$RESPONSE" | grep -q "URL deve ser de YouTube"; then
  echo "✅ PASSOU: SSRF bloqueado em vídeos"
else
  echo "❌ FALHOU: SSRF não foi bloqueado"
  echo "$RESPONSE"
fi

echo -e "\n🔴 Teste 2: SSRF em Webhooks"
RESPONSE=$(curl -s -X POST http://localhost:3000/api/trpc/webhook.create \
  -H "Content-Type: application/json" \
  -d '{"url":"http://localhost:8080/admin","events":["completed"]}')

if echo "$RESPONSE" | grep -q "URL deve ser acessível publicamente"; then
  echo "✅ PASSOU: SSRF bloqueado em webhooks"
else
  echo "❌ FALHOU: SSRF não foi bloqueado"
  echo "$RESPONSE"
fi
EOF

chmod +x test-ssrf.sh
./test-ssrf.sh
```

#### Teste 2: Headers de Segurança

```bash
# Verificar headers
echo "Verificando headers de segurança..."
HEADERS=$(curl -s -I http://localhost:3000/)

echo "$HEADERS" | grep -q "X-Content-Type-Options" && echo "✅ X-Content-Type-Options presente" || echo "❌ X-Content-Type-Options ausente"
echo "$HEADERS" | grep -q "X-Frame-Options" && echo "✅ X-Frame-Options presente" || echo "❌ X-Frame-Options ausente"
echo "$HEADERS" | grep -q "Strict-Transport-Security" && echo "✅ Strict-Transport-Security presente" || echo "❌ Strict-Transport-Security ausente"
echo "$HEADERS" | grep -q "Content-Security-Policy" && echo "✅ Content-Security-Policy presente" || echo "❌ Content-Security-Policy ausente"
```

#### Teste 3: Rate Limiting

```bash
# Testar rate limiting
echo "Testando rate limiting (primeiras 100 devem passar, 101ª deve falhar)..."
for i in {1..105}; do
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/trpc/auth.me)
  if [ $i -eq 100 ]; then
    if [ "$STATUS" = "200" ]; then
      echo "✅ Requisição 100: $STATUS (OK)"
    else
      echo "❌ Requisição 100: $STATUS (esperado 200)"
    fi
  fi
  if [ $i -eq 101 ]; then
    if [ "$STATUS" = "429" ]; then
      echo "✅ Requisição 101: $STATUS (bloqueada corretamente)"
    else
      echo "❌ Requisição 101: $STATUS (esperado 429)"
    fi
  fi
done
```

---

### Tarefa 4.2: Verificar Vulnerabilidades

**Tempo:** 1 hora

```bash
# Verificar vulnerabilidades com npm audit
npm audit

# Verificar com snyk
npm install -g snyk
snyk test

# Ambos devem retornar 0 vulnerabilidades críticas
```

---

### Tarefa 4.3: Validação Final

**Tempo:** 1 hora

```bash
# Checklist final
echo "📋 Checklist de Validação Final"
echo ""
echo "[ ] npm audit retorna 0 vulnerabilidades críticas"
echo "[ ] snyk test retorna 0 vulnerabilidades críticas"
echo "[ ] SSRF bloqueado em vídeos"
echo "[ ] SSRF bloqueado em webhooks"
echo "[ ] Headers de segurança presentes"
echo "[ ] Rate limiting funcionando"
echo "[ ] CSRF protection ativada"
echo "[ ] Logs sanitizados (sem URLs sensíveis)"
echo "[ ] Endpoints públicos protegidos"
echo "[ ] Validação de entrada funcionando"
echo ""
echo "Se todos os itens estão marcados, a plataforma está segura!"
```

---

## 📊 Resumo de Progresso

### Fase 1: Correções Críticas
- [x] Corrigir SSRF em videoQueueRouter
- [x] Corrigir SSRF em webhookRouter
- [x] Validar correções

### Fase 2: Proteções Essenciais
- [ ] Instalar e configurar Helmet
- [ ] Instalar e configurar Rate Limiting
- [ ] Corrigir CSRF

### Fase 3: Melhorias de Validação
- [ ] Criar sistema de logging seguro
- [ ] Melhorar validação de entrada
- [ ] Proteger endpoints públicos
- [ ] Adicionar validação de conectividade

### Fase 4: Testes e Validação
- [ ] Executar testes de SSRF
- [ ] Verificar headers de segurança
- [ ] Testar rate limiting
- [ ] Verificar vulnerabilidades
- [ ] Validação final

---

## 🎯 Próximos Passos

1. Começar pela Fase 1 (Correções Críticas)
2. Fazer commit e push das mudanças
3. Testar em staging antes de produção
4. Fazer deploy em produção após validação
5. Monitorar logs em produção

---

**Guia Preparado por:** Manus AI  
**Data:** 17 de Novembro de 2025  
**Versão:** 1.0
