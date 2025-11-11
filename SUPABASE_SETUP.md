# Guia de Integração Supabase - Dark Clips Platform

## 📋 Visão Geral

Este guia descreve como integrar **Supabase** para persistência de webhooks, notificações e dados de processamento de vídeos na Dark Clips Platform.

## 🚀 Configuração Inicial

### 1. Criar Projeto Supabase

1. Acesse [supabase.com](https://supabase.com)
2. Clique em "New Project"
3. Preencha os dados:
   - **Project Name**: dark-clips-platform
   - **Database Password**: Gere uma senha forte
   - **Region**: Escolha a região mais próxima
4. Clique em "Create new project"

### 2. Obter Credenciais

Após criar o projeto, acesse **Settings → API**:

- **Project URL**: `https://[project-id].supabase.co`
- **Anon Key**: Chave pública para cliente
- **Service Role Key**: Chave privada para servidor

### 3. Configurar Variáveis de Ambiente

Adicione ao seu `.env`:

```bash
SUPABASE_URL=https://[project-id].supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 4. Executar Migrações

Copie o conteúdo de `supabase/migrations/webhooks.sql` e execute no **SQL Editor** do Supabase:

1. Acesse **SQL Editor** no painel do Supabase
2. Clique em "New Query"
3. Cole o conteúdo do arquivo SQL
4. Clique em "Run"

As tabelas serão criadas com as seguintes estruturas:

| Tabela | Descrição |
|--------|-----------|
| `webhooks` | Armazena URLs de webhook dos usuários |
| `notifications` | Registra tentativas de envio de notificações |
| `processing_jobs` | Rastreia status de processamento de vídeos |
| `webhook_logs` | Log detalhado de todas as tentativas de webhook |

## 📚 Usando o Cliente Supabase

### Criar Webhook

```typescript
import { createWebhook } from './server/services/supabaseClient';

const webhook = await createWebhook(
  userId,
  'https://example.com/webhooks/clips',
  ['job.completed', 'job.failed']
);
```

### Listar Webhooks do Usuário

```typescript
import { getUserWebhooks } from './server/services/supabaseClient';

const webhooks = await getUserWebhooks(userId);
```

### Atualizar Webhook

```typescript
import { updateWebhook } from './server/services/supabaseClient';

const updated = await updateWebhook(webhookId, {
  url: 'https://example.com/new-endpoint',
  active: false,
});
```

### Deletar Webhook

```typescript
import { deleteWebhook } from './server/services/supabaseClient';

const success = await deleteWebhook(webhookId);
```

## 🔌 Rotas tRPC para Webhooks

A plataforma expõe as seguintes rotas tRPC para gerenciar webhooks:

### Criar Webhook

```typescript
trpc.webhook.create.useMutation({
  url: 'https://example.com/webhooks',
  events: ['job.completed'],
});
```

### Listar Webhooks

```typescript
const { data: { webhooks } } = trpc.webhook.list.useQuery();
```

### Atualizar Webhook

```typescript
trpc.webhook.update.useMutation({
  id: 'webhook-id',
  url: 'https://example.com/new-url',
  active: true,
});
```

### Deletar Webhook

```typescript
trpc.webhook.delete.useMutation({
  id: 'webhook-id',
});
```

### Testar Webhook

```typescript
trpc.webhook.test.useMutation({
  id: 'webhook-id',
});
```

## 🔐 Segurança

### Row Level Security (RLS)

Todas as tabelas possuem RLS habilitado. As políticas garantem que:

- Usuários só podem ver seus próprios webhooks
- Usuários só podem criar/atualizar/deletar seus próprios webhooks
- Notificações são privadas por usuário

### Assinatura de Webhooks

Todos os webhooks enviados incluem uma assinatura HMAC-SHA256 no header `X-Webhook-Signature`:

```typescript
// Verificar assinatura no seu endpoint
import crypto from 'crypto';

const signature = req.headers['x-webhook-signature'];
const secret = process.env.WEBHOOK_SECRET;
const body = JSON.stringify(req.body);

const hash = crypto
  .createHmac('sha256', secret)
  .update(body)
  .digest('hex');

if (hash !== signature) {
  return res.status(401).json({ error: 'Invalid signature' });
}
```

## 📊 Monitoramento

### Visualizar Webhooks

Acesse **Table Editor** no Supabase e selecione a tabela `webhooks` para ver todos os webhooks registrados.

### Visualizar Notificações

Acesse a tabela `notifications` para ver o histórico de tentativas de envio.

### Visualizar Logs

Acesse a tabela `webhook_logs` para ver logs detalhados de cada tentativa de webhook.

## 🧪 Testes

### Testar Webhook via tRPC

```typescript
const result = await trpc.webhook.test.mutate({
  id: 'webhook-id',
});

console.log(result); // { success: true, statusCode: 200 }
```

### Testar Manualmente

```bash
curl -X POST https://your-webhook-url.com \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Event: job.completed" \
  -H "X-Webhook-Signature: your-signature" \
  -d '{
    "event": "job.completed",
    "jobId": "job-123",
    "payload": {
      "clipsGenerated": 5
    }
  }'
```

## 🚨 Troubleshooting

### Webhooks não estão sendo enviados

1. Verifique se Supabase está configurado corretamente
2. Verifique se a URL do webhook é válida e acessível
3. Verifique os logs em `webhook_logs` para ver erros
4. Teste o webhook manualmente usando a rota `webhook.test`

### Erro de conexão com Supabase

1. Verifique se `SUPABASE_URL` e `SUPABASE_ANON_KEY` estão corretos
2. Verifique se o projeto Supabase está ativo
3. Verifique a conectividade de rede

### RLS bloqueando operações

1. Verifique se o usuário está autenticado
2. Verifique se as políticas de RLS estão corretas
3. Use `SUPABASE_SERVICE_ROLE_KEY` para operações administrativas

## 📚 Referências

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Webhooks Best Practices](https://www.svix.com/webhooks/)

---

*Documentação criada em 2025-11-04 por Manus AI*
