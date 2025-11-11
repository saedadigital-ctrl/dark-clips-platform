# Guia de Configuração para Produção - Dark Clips Platform

## 📋 Visão Geral

Este guia descreve como configurar a **Dark Clips Platform** para produção com Redis gerenciado, notificações por email e webhooks.

## 🔧 Variáveis de Ambiente Necessárias

### Redis - Fila de Processamento

A plataforma requer Redis para processamento assíncrono de vídeos. Existem várias opções:

#### Opção 1: AWS ElastiCache (Recomendado para Produção)

```bash
REDIS_HOST=my-redis.abc123.ng.0001.use1.cache.amazonaws.com
REDIS_PORT=6379
REDIS_PASSWORD=your-password  # Se habilitado
```

**Passos:**
1. Acesse AWS Console → ElastiCache
2. Crie um novo cluster Redis
3. Configure Security Groups para permitir conexão da sua aplicação
4. Copie o endpoint e configure as variáveis acima

#### Opção 2: Heroku Redis

```bash
REDIS_URL=redis://default:password@host:port
```

**Passos:**
1. `heroku addons:create heroku-redis:premium-0`
2. `heroku config:get REDIS_URL`
3. Configure a variável de ambiente

#### Opção 3: Docker Compose (Desenvolvimento/Staging)

```yaml
# docker-compose.yml
version: '3.8'
services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    command: redis-server --appendonly yes

volumes:
  redis-data:
```

```bash
docker-compose up -d
```

### Email - Notificações

Configure SMTP para enviar notificações quando jobs completam:

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@gmail.com
SMTP_PASSWORD=sua-senha-app  # Use App Password, não a senha da conta
SMTP_FROM=noreply@darkclips.com
```

**Provedores Recomendados:**

| Provedor | Host | Porta | Secure |
|----------|------|-------|--------|
| Gmail | smtp.gmail.com | 587 | false |
| SendGrid | smtp.sendgrid.net | 587 | false |
| AWS SES | email-smtp.region.amazonaws.com | 587 | false |
| Mailgun | smtp.mailgun.org | 587 | false |

### Webhooks

Configure webhooks para notificações customizadas:

```bash
WEBHOOK_SECRET=sua-chave-secreta-aqui
```

Os webhooks são enviados para URLs registradas quando jobs completam ou falham.

### Python - Processamento de Vídeos

```bash
PYTHON_PATH=/usr/bin/python3
PYTHON_TIMEOUT=1800000  # 30 minutos em ms
```

**Dependências Python necessárias:**
- pytube
- openai-whisper
- yt-dlp
- ffmpeg (sistema)

Instale com:
```bash
pip install pytube openai-whisper yt-dlp
apt-get install ffmpeg  # Ubuntu/Debian
brew install ffmpeg     # macOS
```

## 🚀 Deployment

### Heroku

```bash
# 1. Criar app
heroku create dark-clips-platform

# 2. Adicionar Redis
heroku addons:create heroku-redis:premium-0

# 3. Configurar variáveis
heroku config:set REDIS_HOST=...
heroku config:set SMTP_HOST=...
# ... outras variáveis

# 4. Deploy
git push heroku main
```

### AWS (EC2 + RDS + ElastiCache)

```bash
# 1. Criar instância EC2
aws ec2 run-instances --image-id ami-xxx --instance-type t3.medium

# 2. Criar ElastiCache Redis
aws elasticache create-cache-cluster \
  --cache-cluster-id dark-clips-redis \
  --engine redis \
  --cache-node-type cache.t3.micro

# 3. Criar RDS MySQL
aws rds create-db-instance \
  --db-instance-identifier dark-clips-db \
  --engine mysql \
  --db-instance-class db.t3.micro

# 4. SSH para EC2 e deploy
ssh -i key.pem ec2-user@instance
git clone ...
pnpm install
pnpm build
NODE_ENV=production pnpm start
```

### Docker

```dockerfile
FROM node:22-alpine

WORKDIR /app

# Instalar Python e FFmpeg
RUN apk add --no-cache python3 py3-pip ffmpeg

# Instalar dependências Python
RUN pip install pytube openai-whisper yt-dlp

# Copiar código
COPY . .

# Instalar dependências Node
RUN pnpm install --frozen-lockfile

# Build
RUN pnpm build

# Expor porta
EXPOSE 3000

# Iniciar
CMD ["node", "dist/server/index.js"]
```

```bash
docker build -t dark-clips:latest .
docker run -p 3000:3000 \
  -e REDIS_HOST=redis \
  -e DATABASE_URL=mysql://... \
  dark-clips:latest
```

## 📊 Monitoramento em Produção

### Redis

```bash
# Verificar conexão
redis-cli -h host -p port ping

# Ver memória usada
redis-cli -h host -p port INFO memory

# Ver operações por segundo
redis-cli -h host -p port INFO stats

# Monitorar em tempo real
redis-cli -h host -p port MONITOR
```

### Logs

Configure logging centralizado:

```bash
# Exemplo com Datadog
npm install dd-trace

# Exemplo com Sentry
npm install @sentry/node
```

### Health Checks

A plataforma expõe um endpoint de health check:

```bash
curl http://localhost:3000/health
```

## 🔐 Segurança

### Redis

- **Sempre use SSL/TLS em produção**
- **Configure firewall** para restringir acesso
- **Use autenticação** com senha forte
- **Monitore conexões** suspeitas

### Email

- **Nunca commit senhas** no repositório
- **Use variáveis de ambiente** para credenciais
- **Valide endereços de email** antes de enviar
- **Implemente rate limiting** para evitar spam

### Webhooks

- **Valide assinatura** de webhooks com WEBHOOK_SECRET
- **Use HTTPS** para URLs de webhook
- **Implemente retry** com backoff exponencial
- **Registre todas as tentativas** de webhook

## 📈 Escalabilidade

### Aumentar Concorrência

Editar `server/services/videoProcessingQueue.ts`:

```typescript
videoWorker = new Worker('video-processing', processVideoJob, {
  connection: redis,
  concurrency: 5,  // Aumentar de 2 para 5
});
```

### Load Balancing

```nginx
upstream dark-clips {
  server app1:3000;
  server app2:3000;
  server app3:3000;
}

server {
  listen 80;
  location / {
    proxy_pass http://dark-clips;
  }
}
```

### Caching

Configure Redis para caching além de fila:

```typescript
// Cache resultados de processamento
const cacheKey = `clips:${videoUrl}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

// ... processar ...

await redis.setex(cacheKey, 86400, JSON.stringify(result)); // 24h
```

## 🧪 Testes em Produção

### Teste de Carga

```bash
# Usar Apache Bench
ab -n 1000 -c 10 http://production.com/api/health

# Usar wrk
wrk -t4 -c100 -d30s http://production.com/api/health
```

### Teste de Failover

1. Parar Redis
2. Verificar que sistema funciona com fallback síncrono
3. Reiniciar Redis
4. Verificar que fila recupera

## 📚 Referências

- [Redis Production](https://redis.io/topics/admin)
- [Heroku Deployment](https://devcenter.heroku.com/)
- [AWS Best Practices](https://aws.amazon.com/architecture/best-practices/)
- [Docker Production](https://docs.docker.com/develop/dev-best-practices/)

---

*Documentação criada em 2025-11-04 por Manus AI*
