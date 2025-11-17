# Plano de Segurança - Dark Clips Platform
## Necessidades para Deixar o Web App Mais Seguro

**Documento Preparado por:** Manus AI  
**Data:** 17 de Novembro de 2025  
**Versão:** 1.0  
**Status:** Pronto para Implementação

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Vulnerabilidades Críticas](#vulnerabilidades-críticas)
3. [Dependências Necessárias](#dependências-necessárias)
4. [Implementação Passo a Passo](#implementação-passo-a-passo)
5. [Testes de Segurança](#testes-de-segurança)
6. [Checklist de Implementação](#checklist-de-implementação)

---

## 🎯 Visão Geral

Este documento fornece um plano completo para melhorar a segurança da Dark Clips Platform. As melhorias estão organizadas por **prioridade** e **complexidade**, permitindo implementação incremental.

### Estrutura de Prioridades

| Nível | Prazo | Impacto | Esforço |
|-------|-------|---------|---------|
| 🔴 **Crítico** | Imediatamente | Bloqueador de produção | Baixo (2-4h) |
| 🟠 **Alto** | 1-2 semanas | Risco significativo | Médio (4-8h) |
| 🟡 **Médio** | 1 mês | Risco moderado | Médio (4-8h) |
| 🟢 **Baixo** | 2-3 meses | Risco baixo | Alto (8-16h) |

---

## 🔴 Vulnerabilidades Críticas

### 1. SSRF (Server-Side Request Forgery) em URLs de Vídeo

**Severidade:** CRÍTICA (CVSS 9.1)  
**Prazo:** Implementar hoje  
**Esforço:** 2-3 horas

#### Problema

O sistema aceita qualquer URL válida sem validar se é de uma plataforma de vídeo permitida. Isso permite ataques de SSRF onde um atacante pode:

- Forçar requisições a localhost (127.0.0.1)
- Acessar IPs privados da rede corporativa (192.168.x.x, 10.0.0.x)
- Escanear portas internas
- Acessar serviços internos (Redis, MySQL, etc)
- Explorar metadata de cloud (AWS, GCP, Azure)

#### Código Vulnerável

**Arquivo:** `server/routers/videoQueueRouter.ts`

```typescript
// ❌ VULNERÁVEL
enqueue: protectedProcedure
  .input(
    z.object({
      videoUrl: z.string().url('URL inválida'), // Apenas valida se é URL!
      numberOfClips: z.number().int().min(1).max(20).default(5),
    })
  )
```

#### Solução

Adicionar validação de domínio e rejeitar IPs privados:

```typescript
// ✅ SEGURO
import { URL } from 'url';

const isPrivateIP = (hostname: string): boolean => {
  // Rejeitar IPs privados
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

enqueue: protectedProcedure
  .input(
    z.object({
      videoUrl: videoUrlSchema,
      numberOfClips: z.number().int().min(1).max(20).default(5),
    })
  )
```

---

### 2. SSRF em Webhooks

**Severidade:** CRÍTICA (CVSS 9.1)  
**Prazo:** Implementar hoje  
**Esforço:** 2-3 horas

#### Problema

Similar ao anterior, webhooks aceitam URLs de localhost, permitindo ataques de SSRF quando o sistema tentar fazer POST para a URL armazenada.

#### Código Vulnerável

**Arquivo:** `server/routers/webhookRouter.ts`

```typescript
// ❌ VULNERÁVEL
create: protectedProcedure
  .input(
    z.object({
      url: z.string().url('URL inválida'), // Sem validação de domínio
      events: z.array(z.string()),
    })
  )
```

#### Solução

Adicionar validação de domínio público:

```typescript
// ✅ SEGURO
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

create: protectedProcedure
  .input(
    z.object({
      url: webhookUrlSchema,
      events: z.array(z.string()),
    })
  )
  .mutation(async ({ input, ctx }) => {
    // Adicionar verificação de conectividade
    try {
      const response = await fetch(input.url, {
        method: 'HEAD',
        timeout: 5000,
      });
      
      if (!response.ok) {
        throw new Error('URL não respondeu corretamente');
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

## 🟠 Vulnerabilidades Altas

### 3. Falta de Rate Limiting

**Severidade:** ALTA (CVSS 7.5)  
**Prazo:** 1-2 semanas  
**Esforço:** 2-3 horas

#### Problema

Sem rate limiting, um atacante pode:
- Fazer força bruta em autenticação
- Consumir recursos do servidor (DoS)
- Explorar APIs sem limite de requisições

#### Solução

Instalar e configurar `express-rate-limit`:

```bash
npm install express-rate-limit
```

**Arquivo:** `server/_core/index.ts`

```typescript
import rateLimit from 'express-rate-limit';

// Rate limiter geral (15 min, 100 req por IP)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Muitas requisições, tente novamente mais tarde',
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter para login (15 min, 5 tentativas)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Muitas tentativas de login, tente novamente em 15 minutos',
  skipSuccessfulRequests: true,
});

// Rate limiter para processamento de vídeos (1 hora, 10 vídeos)
const videoProcessingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Limite de processamento de vídeos atingido. Tente novamente em 1 hora',
  keyGenerator: (req) => req.user?.id || req.ip,
});

// Aplicar limiters
app.use('/api/', generalLimiter);
app.post('/api/oauth/callback', loginLimiter);
app.post('/api/trpc/videoQueue.enqueue', videoProcessingLimiter);
```

---

### 4. Headers de Segurança Ausentes

**Severidade:** ALTA (CVSS 7.2)  
**Prazo:** 1-2 semanas  
**Esforço:** 1-2 horas

#### Problema

O servidor não envia headers de segurança importantes, deixando a aplicação vulnerável a:
- XSS (Cross-Site Scripting)
- Clickjacking
- MIME type sniffing
- Man-in-the-Middle

#### Solução

Instalar e configurar `helmet`:

```bash
npm install helmet
```

**Arquivo:** `server/_core/index.ts`

```typescript
import helmet from 'helmet';

const app = express();

// Aplicar helmet com configurações customizadas
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // Vite precisa disso
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://api.manus.im'],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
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
}));
```

---

### 5. CSRF Inadequado

**Severidade:** ALTA (CVSS 7.1)  
**Prazo:** 1-2 semanas  
**Esforço:** 1 hora

#### Problema

Cookies usam `sameSite: "none"`, permitindo CSRF em certos cenários.

#### Solução

Alterar configuração de cookies:

**Arquivo:** `server/_core/cookies.ts`

```typescript
// ❌ ATUAL (Vulnerável)
return {
  httpOnly: true,
  path: "/",
  sameSite: "none", // ❌ Perigoso!
  secure: isSecureRequest(req),
};

// ✅ RECOMENDADO
return {
  httpOnly: true,
  path: "/",
  sameSite: "strict", // ✅ Melhor proteção
  secure: isSecureRequest(req),
};

// OU se precisar de cross-site navigation
return {
  httpOnly: true,
  path: "/",
  sameSite: "lax", // ✅ Bom balanço
  secure: isSecureRequest(req),
};
```

---

## 🟡 Vulnerabilidades Médias

### 6. Validação de Entrada Incompleta

**Severidade:** MÉDIA (CVSS 5.3)  
**Prazo:** 1 mês  
**Esforço:** 4-6 horas

#### Problema

Campos de texto não têm limites de comprimento ou validação de caracteres especiais.

#### Solução

Adicionar validação mais rigorosa com Zod:

**Arquivo:** `server/routers.ts`

```typescript
// ❌ ATUAL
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

// ✅ RECOMENDADO
video: router({
  upload: protectedProcedure
    .input(z.object({
      title: z.string()
        .min(1, 'Título é obrigatório')
        .max(255, 'Título não pode ter mais de 255 caracteres')
        .trim(),
      description: z.string()
        .max(2000, 'Descrição não pode ter mais de 2000 caracteres')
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

---

### 7. Exposição de Informações em Logs

**Severidade:** MÉDIA (CVSS 5.2)  
**Prazo:** 1 mês  
**Esforço:** 4-6 horas

#### Problema

URLs completas (incluindo possíveis tokens) são logadas em console.

#### Solução

Sanitizar logs antes de exibir:

**Arquivo:** Criar `server/_core/logger.ts`

```typescript
export const sanitizeUrl = (url: string): string => {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.hostname}${parsed.pathname}`;
  } catch {
    return '[URL inválida]';
  }
};

export const logger = {
  info: (message: string, data?: any) => {
    if (data?.url) {
      data.url = sanitizeUrl(data.url);
    }
    console.log(`[INFO] ${message}`, data);
  },
  
  error: (message: string, error?: any) => {
    if (error?.url) {
      error.url = sanitizeUrl(error.url);
    }
    console.error(`[ERROR] ${message}`, error);
  },
  
  debug: (message: string, data?: any) => {
    if (process.env.NODE_ENV === 'development') {
      if (data?.url) {
        data.url = sanitizeUrl(data.url);
      }
      console.debug(`[DEBUG] ${message}`, data);
    }
  },
};
```

Usar em todo o código:

```typescript
// ❌ ANTES
console.log('Processando URL:', url);

// ✅ DEPOIS
import { logger } from './logger';
logger.info('Processando vídeo', { url });
```

---

### 8. Endpoints Públicos sem Autenticação

**Severidade:** MÉDIA (CVSS 5.0)  
**Prazo:** 1 mês  
**Esforço:** 4-6 horas

#### Problema

Endpoint `getJobStatus` é público, permitindo que qualquer pessoa veja status de jobs de outros usuários.

#### Solução

Adicionar verificação de ownership:

**Arquivo:** `server/routers/videoQueueRouter.ts`

```typescript
// ❌ ATUAL (Público)
getStatus: publicProcedure
  .input(z.object({ jobId: z.string() }))
  .query(async ({ input }) => {
    const status = await getJobStatus(input.jobId);
    return { success: true, data: status };
  }),

// ✅ RECOMENDADO (Protegido)
getStatus: protectedProcedure
  .input(z.object({ jobId: z.string() }))
  .query(async ({ input, ctx }) => {
    const job = await getJobStatus(input.jobId);
    
    // Verificar se o job pertence ao usuário
    if (job.userId !== ctx.user.id && ctx.user.role !== 'admin') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Você não tem permissão para acessar este job',
      });
    }
    
    return { success: true, data: job };
  }),
```

---

## 📦 Dependências Necessárias

### Instalação

```bash
# Proteção contra ataques comuns
npm install helmet express-rate-limit

# Validação e sanitização
npm install zod

# Logging seguro
npm install winston pino

# Monitoramento
npm install sentry-node

# Testes de segurança
npm install --save-dev owasp-zap-cli snyk
```

### Package.json Atualizado

```json
{
  "dependencies": {
    "helmet": "^7.1.0",
    "express-rate-limit": "^7.1.5",
    "zod": "^3.22.4",
    "winston": "^3.11.0",
    "pino": "^8.17.2",
    "@sentry/node": "^7.88.0"
  },
  "devDependencies": {
    "owasp-zap-cli": "^2.0.0",
    "snyk": "^1.1274.0"
  }
}
```

---

## 🔧 Implementação Passo a Passo

### Fase 1: Correções Críticas (Dia 1)

#### Passo 1: Corrigir SSRF em videoQueueRouter

1. Abrir `server/routers/videoQueueRouter.ts`
2. Adicionar funções de validação (isPrivateIP, isAllowedVideoProvider)
3. Atualizar schema de validação com `videoUrlSchema`
4. Testar com URLs de localhost (devem ser rejeitadas)
5. Testar com URLs de YouTube (devem ser aceitas)

**Tempo estimado:** 1 hora

#### Passo 2: Corrigir SSRF em webhookRouter

1. Abrir `server/routers/webhookRouter.ts`
2. Adicionar função de validação (isPublicDomain)
3. Atualizar schema com `webhookUrlSchema`
4. Adicionar teste de conectividade com fetch
5. Testar com URLs de localhost (devem ser rejeitadas)

**Tempo estimado:** 1 hora

#### Passo 3: Testar e Validar

1. Executar `npm run dev`
2. Testar com URLs inválidas (devem retornar erro 400)
3. Testar com URLs válidas (devem funcionar)
4. Verificar mensagens de erro no frontend

**Tempo estimado:** 1 hora

---

### Fase 2: Proteções Essenciais (Semana 1)

#### Passo 4: Instalar e Configurar Helmet

1. Executar `npm install helmet`
2. Abrir `server/_core/index.ts`
3. Adicionar import e configuração de helmet
4. Testar headers de segurança com curl:
   ```bash
   curl -I https://localhost:3000/
   ```
5. Verificar presença de headers: X-Content-Type-Options, X-Frame-Options, etc

**Tempo estimado:** 1 hora

#### Passo 5: Instalar e Configurar Rate Limiting

1. Executar `npm install express-rate-limit`
2. Abrir `server/_core/index.ts`
3. Adicionar limiters (geral, login, processamento)
4. Aplicar limiters às rotas
5. Testar com múltiplas requisições rápidas

**Tempo estimado:** 1 hora

#### Passo 6: Corrigir CSRF

1. Abrir `server/_core/cookies.ts`
2. Alterar `sameSite` de "none" para "strict" ou "lax"
3. Testar login e operações cross-site

**Tempo estimado:** 30 minutos

---

### Fase 3: Melhorias de Validação (Semana 2-3)

#### Passo 7: Melhorar Validação de Entrada

1. Abrir `server/routers.ts`
2. Adicionar limites de comprimento e validação de caracteres
3. Testar com strings muito longas (devem ser rejeitadas)
4. Testar com caracteres especiais

**Tempo estimado:** 2-3 horas

#### Passo 8: Implementar Logging Seguro

1. Criar `server/_core/logger.ts` com funções de sanitização
2. Substituir todos os `console.log` por `logger.info`
3. Substituir todos os `console.error` por `logger.error`
4. Verificar logs para garantir que URLs são sanitizadas

**Tempo estimado:** 2-3 horas

#### Passo 9: Proteger Endpoints Públicos

1. Revisar todos os `publicProcedure`
2. Converter para `protectedProcedure` quando apropriado
3. Adicionar verificação de ownership
4. Testar acesso não autorizado (devem retornar erro 403)

**Tempo estimado:** 2-3 horas

---

### Fase 4: Testes e Validação (Semana 4)

#### Passo 10: Testes de Segurança

1. Executar testes de SSRF com URLs maliciosas
2. Executar testes de rate limiting
3. Verificar headers de segurança
4. Testar CSRF com formulários cross-site
5. Validar logs sanitizados

**Tempo estimado:** 2-3 horas

#### Passo 11: Documentação

1. Atualizar README com práticas de segurança
2. Criar guia de segurança para desenvolvedores
3. Documentar todas as mudanças

**Tempo estimado:** 1-2 horas

---

## ✅ Testes de Segurança

### Teste 1: SSRF em Vídeos

```bash
# Teste com localhost (deve falhar)
curl -X POST http://localhost:3000/api/trpc/videoQueue.enqueue \
  -H "Content-Type: application/json" \
  -d '{"videoUrl":"http://localhost:8080/admin","numberOfClips":5}'

# Resposta esperada:
# {"error":{"code":"BAD_REQUEST","message":"URL deve ser de YouTube, Vimeo..."}}
```

### Teste 2: SSRF em Webhooks

```bash
# Teste com localhost (deve falhar)
curl -X POST http://localhost:3000/api/trpc/webhook.create \
  -H "Content-Type: application/json" \
  -d '{"url":"http://localhost:8080/admin","events":["completed"]}'

# Resposta esperada:
# {"error":{"code":"BAD_REQUEST","message":"URL deve ser acessível publicamente"}}
```

### Teste 3: Rate Limiting

```bash
# Fazer 101 requisições em 15 minutos (deve falhar na 101ª)
for i in {1..101}; do
  curl http://localhost:3000/api/trpc/auth.me
done

# Resposta esperada na 101ª:
# {"error":{"code":"TOO_MANY_REQUESTS","message":"Muitas requisições..."}}
```

### Teste 4: Headers de Segurança

```bash
curl -I http://localhost:3000/

# Verificar presença de:
# X-Content-Type-Options: nosniff
# X-Frame-Options: DENY
# X-XSS-Protection: 1; mode=block
# Strict-Transport-Security: max-age=31536000
# Content-Security-Policy: default-src 'self'
```

---

## 📋 Checklist de Implementação

### Fase 1: Crítico (Dia 1)
- [ ] Corrigir SSRF em videoQueueRouter
- [ ] Corrigir SSRF em webhookRouter
- [ ] Testar URLs de localhost (devem ser rejeitadas)
- [ ] Testar URLs válidas (devem funcionar)
- [ ] Atualizar todo.md com conclusão

### Fase 2: Alto (Semana 1)
- [ ] Instalar helmet
- [ ] Configurar headers de segurança
- [ ] Instalar express-rate-limit
- [ ] Configurar limiters
- [ ] Alterar sameSite para "strict"
- [ ] Testar headers com curl
- [ ] Testar rate limiting
- [ ] Atualizar todo.md

### Fase 3: Médio (Semana 2-3)
- [ ] Melhorar validação de entrada
- [ ] Criar logger.ts
- [ ] Sanitizar todos os logs
- [ ] Proteger endpoints públicos
- [ ] Adicionar verificação de ownership
- [ ] Testar acesso não autorizado
- [ ] Atualizar todo.md

### Fase 4: Testes (Semana 4)
- [ ] Executar testes de SSRF
- [ ] Executar testes de rate limiting
- [ ] Verificar headers de segurança
- [ ] Testar CSRF
- [ ] Validar logs sanitizados
- [ ] Atualizar documentação
- [ ] Criar checkpoint final

---

## 📊 Resumo de Esforço

| Fase | Tarefas | Horas | Prazo |
|------|---------|-------|-------|
| 1 - Crítico | 3 | 3 | Dia 1 |
| 2 - Alto | 6 | 5 | Semana 1 |
| 3 - Médio | 9 | 8 | Semana 2-3 |
| 4 - Testes | 6 | 3 | Semana 4 |
| **Total** | **24** | **19** | **4 semanas** |

---

## 🎯 Próximos Passos

1. **Hoje:** Implementar correções críticas de SSRF
2. **Semana 1:** Implementar proteções essenciais (Helmet, Rate Limiting, CSRF)
3. **Semana 2-3:** Melhorar validação e logging
4. **Semana 4:** Testes e documentação
5. **Após conclusão:** Fazer deploy em produção com confiança

---

## 📚 Referências

- [OWASP Top 10 2021](https://owasp.org/Top10/)
- [SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- [Helmet.js Documentation](https://helmetjs.github.io/)
- [Express Rate Limit](https://github.com/nfriedly/express-rate-limit)
- [CVSS Calculator](https://www.first.org/cvss/calculator/3.1)

---

**Documento Preparado por:** Manus AI  
**Data:** 17 de Novembro de 2025  
**Versão:** 1.0  
**Status:** Pronto para Implementação
