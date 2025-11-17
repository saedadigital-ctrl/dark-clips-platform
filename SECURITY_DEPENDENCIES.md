# Checklist de Dependências e Ferramentas de Segurança
## Dark Clips Platform

---

## 📦 Dependências NPM Necessárias

### Instalação Rápida

```bash
# Proteção contra ataques
npm install helmet express-rate-limit

# Logging seguro
npm install winston pino

# Monitoramento de segurança
npm install @sentry/node

# Validação (já instalado)
npm install zod

# Desenvolvimento
npm install --save-dev snyk
```

### Dependências Detalhadas

| Pacote | Versão | Propósito | Crítico |
|--------|--------|----------|---------|
| `helmet` | ^7.1.0 | Headers de segurança HTTP | ✅ Sim |
| `express-rate-limit` | ^7.1.5 | Proteção contra DoS | ✅ Sim |
| `zod` | ^3.22.4 | Validação de entrada | ✅ Sim |
| `winston` | ^3.11.0 | Logging estruturado | 🟡 Recomendado |
| `pino` | ^8.17.2 | Logging de alta performance | 🟡 Recomendado |
| `@sentry/node` | ^7.88.0 | Monitoramento de erros | 🟡 Recomendado |
| `snyk` | ^1.1274.0 | Verificação de vulnerabilidades | 🟢 Opcional |

---

## 🔧 Ferramentas de Segurança

### Verificação de Vulnerabilidades

#### 1. Snyk

Verifica dependências em busca de vulnerabilidades conhecidas.

```bash
# Instalar
npm install -g snyk

# Verificar vulnerabilidades
snyk test

# Monitorar continuamente
snyk monitor
```

#### 2. npm audit

Ferramenta nativa do npm para auditoria de segurança.

```bash
# Verificar vulnerabilidades
npm audit

# Corrigir automaticamente
npm audit fix

# Corrigir com força (pode quebrar compatibilidade)
npm audit fix --force
```

#### 3. OWASP Dependency-Check

Verifica dependências contra banco de dados de vulnerabilidades.

```bash
# Instalar
npm install --save-dev dependency-check

# Verificar
npx dependency-check --scan .
```

---

## 🧪 Ferramentas de Teste de Segurança

### 1. Teste Manual de SSRF

```bash
# Script para testar SSRF
cat > test-ssrf.sh << 'EOF'
#!/bin/bash

echo "🔴 Teste 1: SSRF em Vídeos"
curl -X POST http://localhost:3000/api/trpc/videoQueue.enqueue \
  -H "Content-Type: application/json" \
  -d '{"videoUrl":"http://localhost:8080/admin","numberOfClips":5}'

echo -e "\n🔴 Teste 2: SSRF em Webhooks"
curl -X POST http://localhost:3000/api/trpc/webhook.create \
  -H "Content-Type: application/json" \
  -d '{"url":"http://localhost:8080/admin","events":["completed"]}'

echo -e "\n✅ Testes concluídos"
EOF

chmod +x test-ssrf.sh
./test-ssrf.sh
```

### 2. Teste de Headers de Segurança

```bash
# Verificar headers
curl -I http://localhost:3000/

# Verificar com mais detalhes
curl -v http://localhost:3000/ 2>&1 | grep -i "< [a-z]"
```

### 3. Teste de Rate Limiting

```bash
# Script para testar rate limiting
cat > test-rate-limit.sh << 'EOF'
#!/bin/bash

echo "Testando rate limiting..."
for i in {1..110}; do
  echo -n "Requisição $i: "
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/trpc/auth.me
  sleep 0.1
done
EOF

chmod +x test-rate-limit.sh
./test-rate-limit.sh
```

---

## 📋 Checklist de Instalação

### Passo 1: Instalar Dependências Críticas

```bash
# [ ] Helmet
npm install helmet

# [ ] Express Rate Limit
npm install express-rate-limit

# [ ] Verificar instalação
npm list helmet express-rate-limit
```

### Passo 2: Instalar Ferramentas de Logging

```bash
# [ ] Winston
npm install winston

# [ ] Pino
npm install pino

# [ ] Verificar instalação
npm list winston pino
```

### Passo 3: Instalar Ferramentas de Monitoramento

```bash
# [ ] Sentry
npm install @sentry/node

# [ ] Verificar instalação
npm list @sentry/node
```

### Passo 4: Instalar Ferramentas de Desenvolvimento

```bash
# [ ] Snyk
npm install --save-dev snyk

# [ ] Verificar instalação
npm list snyk
```

### Passo 5: Atualizar package.json

Adicionar scripts de segurança ao `package.json`:

```json
{
  "scripts": {
    "security:audit": "npm audit && snyk test",
    "security:fix": "npm audit fix && snyk fix",
    "security:check": "npm audit --audit-level=moderate",
    "test:ssrf": "bash test-ssrf.sh",
    "test:headers": "curl -I http://localhost:3000/",
    "test:rate-limit": "bash test-rate-limit.sh"
  }
}
```

Executar:

```bash
npm run security:audit
npm run security:check
npm run test:ssrf
npm run test:headers
npm run test:rate-limit
```

---

## 🔐 Configuração de Ambiente

### Variáveis de Ambiente Recomendadas

Adicionar ao `.env` (não fazer commit):

```env
# Segurança
NODE_ENV=production
HELMET_CSP=true
RATE_LIMIT_ENABLED=true

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Monitoramento
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
SENTRY_ENVIRONMENT=production
SENTRY_TRACES_SAMPLE_RATE=0.1

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_LOGIN_MAX=5

# SSRF Prevention
ALLOWED_VIDEO_DOMAINS=youtube.com,youtu.be,vimeo.com,instagram.com,tiktok.com
ALLOWED_WEBHOOK_DOMAINS=example.com,webhook.site
```

---

## 🚀 Verificação Pré-Deploy

### Checklist Final

- [ ] npm audit retorna 0 vulnerabilidades críticas
- [ ] snyk test retorna 0 vulnerabilidades críticas
- [ ] Todos os headers de segurança presentes
- [ ] Rate limiting funcionando
- [ ] SSRF bloqueado em vídeos
- [ ] SSRF bloqueado em webhooks
- [ ] Logs sanitizados (sem URLs sensíveis)
- [ ] Endpoints públicos protegidos
- [ ] CSRF protection ativada
- [ ] Testes de segurança passando

---

## 📊 Matriz de Dependências

```
helmet
├── express (já instalado)
└── Sem dependências externas

express-rate-limit
├── express (já instalado)
└── Sem dependências externas

winston
├── colors
├── logform
├── one-time
├── readable-stream
├── stack-trace
└── triple-beam

pino
├── atomic-sleep
├── fast-redact
├── on-exit-leak-free
├── pino-std-serializers
└── process-warning

@sentry/node
├── @sentry/core
├── @sentry/tracing
├── @sentry/utils
└── Múltiplas dependências

zod (já instalado)
└── Sem dependências externas
```

---

## ⚠️ Notas Importantes

### Compatibilidade

- **Node.js:** Versão 16+ recomendada
- **Express:** Versão 4.17+ recomendada
- **TypeScript:** Versão 4.5+ recomendada

### Possíveis Conflitos

- Helmet pode conflitar com CORS se não configurado corretamente
- Rate limiting pode afetar performance em alta carga
- Winston/Pino podem aumentar overhead de logging

### Mitigação

```typescript
// Configurar CORS com Helmet
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Configurar rate limiting com bypass para health checks
const limiter = rateLimit({
  skip: (req) => req.path === '/health',
});

// Configurar logging com sampling
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      singleLine: false,
    },
  },
});
```

---

## 🔄 Atualização Contínua

### Verificar Atualizações Regularmente

```bash
# Verificar atualizações disponíveis
npm outdated

# Atualizar dependências menores
npm update

# Atualizar para versão major (com cuidado)
npm install helmet@latest
```

### Monitorar Vulnerabilidades

```bash
# Configurar monitoramento contínuo com Snyk
snyk monitor

# Verificar relatório em https://app.snyk.io/
```

---

## 📞 Suporte e Recursos

### Documentação Oficial

- [Helmet.js](https://helmetjs.github.io/)
- [Express Rate Limit](https://github.com/nfriedly/express-rate-limit)
- [Zod](https://zod.dev/)
- [Winston](https://github.com/winstonjs/winston)
- [Pino](https://getpino.io/)
- [Sentry](https://docs.sentry.io/platforms/node/)

### Comunidade

- [OWASP](https://owasp.org/)
- [Node.js Security](https://nodejs.org/en/docs/guides/security/)
- [Express Security](https://expressjs.com/en/advanced/best-practice-security.html)

---

**Documento Preparado por:** Manus AI  
**Data:** 17 de Novembro de 2025  
**Versão:** 1.0
