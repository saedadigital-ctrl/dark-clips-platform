# 🚀 Deploy da Dark Clips Platform no Render (Gratuito)

Este guia te ensina a fazer deploy **100% gratuito** da Dark Clips Platform no Render em menos de 10 minutos.

---

## 📋 Pré-requisitos

Antes de começar, você precisa ter:

1. ✅ Conta no GitHub (gratuita)
2. ✅ Conta no Render (gratuita) - https://render.com/
3. ✅ Chave da OpenAI API - https://platform.openai.com/api-keys
4. ✅ Repositório no GitHub com o código (você vai criar agora)

---

## 🎯 Passo 1: Criar Repositório no GitHub

### Opção A: Via Interface do GitHub (Mais Fácil)

1. Acesse: https://github.com/new
2. Nome do repositório: `dark-clips-platform`
3. Descrição: `Plataforma para transformar vídeos longos em clipes virais`
4. Visibilidade: **Public** (para usar Render gratuito)
5. Clique em **"Create repository"**

### Opção B: Via Linha de Comando

```bash
# 1. Navegar até o projeto
cd /home/ubuntu/dark_clips_platform

# 2. Inicializar git (se ainda não tiver)
git init

# 3. Adicionar todos os arquivos
git add .

# 4. Fazer commit inicial
git commit -m "Initial commit - Dark Clips Platform"

# 5. Adicionar remote (substitua SEU_USUARIO)
git remote add origin https://github.com/SEU_USUARIO/dark-clips-platform.git

# 6. Fazer push
git branch -M main
git push -u origin main
```

---

## 🎯 Passo 2: Deploy no Render

### 2.1 Criar Conta no Render

1. Acesse: https://render.com/
2. Clique em **"Get Started"**
3. Faça login com GitHub (recomendado)
4. Autorize o Render a acessar seus repositórios

### 2.2 Criar Web Service

1. No dashboard do Render, clique em **"New +"**
2. Selecione **"Web Service"**
3. Conecte seu repositório `dark-clips-platform`
4. Configure:

```
Name: dark-clips-platform
Region: Oregon (US West)
Branch: main
Runtime: Node
Build Command: pnpm install && pnpm run build
Start Command: pnpm start
Plan: Free
```

5. Clique em **"Advanced"** e adicione variáveis de ambiente:

```
NODE_ENV=production
PORT=3000
```

6. Clique em **"Create Web Service"**

### 2.3 Criar PostgreSQL Database

1. No dashboard, clique em **"New +"**
2. Selecione **"PostgreSQL"**
3. Configure:

```
Name: dark-clips-db
Database: darkclips
User: darkclips
Region: Oregon (US West)
Plan: Free
```

4. Clique em **"Create Database"**
5. Copie a **"Internal Database URL"** (começa com `postgresql://`)

### 2.4 Criar Redis (Opcional mas Recomendado)

1. No dashboard, clique em **"New +"**
2. Selecione **"Redis"**
3. Configure:

```
Name: dark-clips-redis
Region: Oregon (US West)
Plan: Free
Maxmemory Policy: noeviction
```

4. Clique em **"Create Redis"**
5. Copie a **"Internal Redis URL"** (começa com `redis://`)

### 2.5 Configurar Variáveis de Ambiente

1. Volte para o **Web Service** (dark-clips-platform)
2. Clique na aba **"Environment"**
3. Adicione as seguintes variáveis:

```bash
# Obrigatórias
DATABASE_URL=postgresql://... # Cole a URL do PostgreSQL
OPENAI_API_KEY=sk-... # Sua chave da OpenAI
JWT_SECRET=... # Gere um valor aleatório (ex: openssl rand -base64 32)

# Opcionais
REDIS_URL=redis://... # Cole a URL do Redis (se criou)
VITE_APP_TITLE=Dark Clips Platform
VITE_APP_LOGO=/logo.png

# Geradas automaticamente pelo Render
PORT=3000
NODE_ENV=production
```

4. Clique em **"Save Changes"**

---

## 🎯 Passo 3: Aguardar Deploy

1. O Render vai automaticamente:
   - Instalar dependências (`pnpm install`)
   - Fazer build do projeto (`pnpm run build`)
   - Iniciar o servidor (`pnpm start`)

2. Acompanhe os logs na aba **"Logs"**

3. Quando ver a mensagem **"Server running on http://localhost:3000/"**, está pronto!

4. Acesse sua aplicação em: `https://dark-clips-platform.onrender.com`

---

## ✅ Verificar se Está Funcionando

1. Acesse: `https://dark-clips-platform.onrender.com`
2. Você deve ver a página inicial da Dark Clips Platform
3. Faça login com Manus OAuth
4. Teste processar um vídeo curto do YouTube

---

## ⚠️ Limitações do Plano Gratuito

### Hibernação Automática
- Servidor "hiberna" após **15 minutos** sem uso
- Leva ~30 segundos para "acordar" na primeira requisição

**Solução:** Usar cron-job.org para fazer ping a cada 10 minutos

1. Acesse: https://cron-job.org/
2. Crie conta gratuita
3. Adicione novo job:
   ```
   URL: https://dark-clips-platform.onrender.com/health
   Intervalo: A cada 10 minutos
   Horário: 8h-22h (horário comercial)
   ```

### Recursos Limitados
- **CPU:** Compartilhada (processamento mais lento)
- **RAM:** 512MB
- **Bandwidth:** 100GB/mês
- **Build Time:** 15 minutos máximo

**Suficiente para:** 50-100 vídeos/mês, 100-500 usuários

---

## 🔧 Troubleshooting

### Erro: "Build failed"

**Causa:** Dependências não instaladas corretamente

**Solução:**
```bash
# Verificar se package.json tem todas as dependências
# Tentar build localmente primeiro
pnpm install
pnpm run build
```

### Erro: "Application failed to respond"

**Causa:** Servidor não está escutando na porta correta

**Solução:**
- Verificar se variável `PORT` está configurada
- Verificar logs do Render para erros

### Erro: "Database connection failed"

**Causa:** `DATABASE_URL` incorreta ou banco não criado

**Solução:**
1. Verificar se PostgreSQL foi criado
2. Copiar **Internal Database URL** (não External)
3. Adicionar em Environment Variables

### Erro: "OpenAI API key invalid"

**Causa:** `OPENAI_API_KEY` incorreta ou sem créditos

**Solução:**
1. Verificar chave em: https://platform.openai.com/api-keys
2. Verificar se tem créditos disponíveis
3. Recriar chave se necessário

---

## 🚀 Próximos Passos

### 1. Configurar Domínio Customizado (Opcional)

1. No Render, vá em **Settings → Custom Domain**
2. Adicione seu domínio (ex: `darkclips.com`)
3. Configure DNS conforme instruções do Render
4. SSL/HTTPS é automático e gratuito

### 2. Configurar Webhooks (Opcional)

1. Criar conta no Supabase (gratuito)
2. Adicionar variáveis:
   ```
   SUPABASE_URL=https://...
   SUPABASE_KEY=...
   ```
3. Webhooks vão armazenar logs de processamento

### 3. Monitorar Uso

1. Dashboard do Render mostra:
   - Uso de CPU/RAM
   - Bandwidth consumido
   - Logs de erros
   - Tempo de resposta

2. Quando atingir limites do gratuito:
   - Upgrade para $7/mês (Starter)
   - Ou migrar para VPS ($12/mês)

---

## 💰 Quando Fazer Upgrade?

### Continuar no Gratuito se:
- ✅ < 50 vídeos/mês
- ✅ < 100 usuários
- ✅ Não se importa com hibernação
- ✅ Processamento pode ser lento

### Fazer Upgrade para $7/mês se:
- ⚠️ 50-200 vídeos/mês
- ⚠️ 100-500 usuários
- ⚠️ Precisa de servidor sempre ativo
- ⚠️ Processamento mais rápido

### Migrar para VPS $12/mês se:
- 🔴 > 200 vídeos/mês
- 🔴 > 500 usuários
- 🔴 Precisa de controle total
- 🔴 Processamento muito rápido

---

## 📚 Recursos Úteis

- **Documentação do Render:** https://render.com/docs
- **Status do Render:** https://status.render.com/
- **Suporte do Render:** https://render.com/support
- **Comunidade:** https://community.render.com/

---

## ✅ Checklist Final

- [ ] Repositório criado no GitHub
- [ ] Web Service criado no Render
- [ ] PostgreSQL criado e conectado
- [ ] Redis criado (opcional)
- [ ] Variáveis de ambiente configuradas
- [ ] Deploy concluído com sucesso
- [ ] Aplicação acessível via URL
- [ ] Login funcionando
- [ ] Processamento de vídeo testado
- [ ] Cron job configurado (opcional)

---

## 🎉 Parabéns!

Sua Dark Clips Platform está no ar e funcionando **100% de graça**!

Agora você pode:
1. Compartilhar a URL com usuários beta
2. Coletar feedback
3. Começar a monetizar
4. Escalar conforme cresce

**Próximo passo:** Conseguir seus primeiros 10 clientes pagantes! 🚀
