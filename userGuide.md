# Dark Clips Platform - Guia de Usuário

## Sobre a Plataforma

**URL do Site:** https://dark-clips-platform.manus.space (após publicação)

**Propósito:** A Dark Clips Platform transforma vídeos longos em clipes curtos e monetizáveis para YouTube Shorts, TikTok e Instagram, automatizando transcrição, cortes inteligentes, legendas e publicação multi-plataforma.

**Acesso:** Login obrigatório via Manus OAuth. Papéis: Admin (gestão completa), Editor (edição de clipes), Visualizador (visualização apenas).

---

## Powered by Manus

**Stack Tecnológico:**
- **Frontend:** React 19 + TypeScript + Tailwind CSS 4 + shadcn/ui
- **Backend:** Node.js + Express 4 + tRPC 11
- **Banco de Dados:** MySQL com Drizzle ORM
- **Autenticação:** Manus OAuth integrado
- **Armazenamento:** AWS S3 para vídeos e clipes
- **Processamento:** Integração com Whisper API para transcrição automática
- **Deployment:** Auto-scaling infrastructure com global CDN

---

## Usando Sua Plataforma

### 1. Fazer Upload de Vídeos

Clique em "Vídeos" na navegação principal e selecione "Fazer Upload de Vídeo". Você pode:
- **Clicar para selecionar** um arquivo do seu computador
- **Arrastar e soltar** um vídeo na área designada
- Formatos suportados: MP4, MOV, WebM (até 2GB)

Após o upload, a plataforma inicia automaticamente a transcrição do áudio usando IA.

### 2. Gerenciar Vídeos

Na aba "Vídeos", você vê todos os seus uploads com status de processamento:
- **Pendente:** Aguardando processamento
- **Processando:** Transcrição em andamento
- **Concluído:** Pronto para criar clipes
- **Falha:** Tente fazer upload novamente

Clique em "Ver Detalhes" para acessar a transcrição completa e criar clipes.

### 3. Criar Clipes Automaticamente

A plataforma detecta automaticamente momentos relevantes na transcrição (palavras-chave, entonação, intensidade). Você pode:
- **Revisar sugestões** de clipes (30-90 segundos)
- **Ajustar manualmente** início e duração
- **Escolher formato:** Vertical (9:16), Quadrado (1:1) ou Horizontal (16:9)

### 4. Adicionar Legendas e Branding

Para cada clipe, você pode:
- **Gerar legendas automáticas** sincronizadas com o áudio
- **Personalizar estilo:** Fontes, cores, emojis
- **Aplicar marca:** Logo, cores da empresa, intro/outro
- **Exportar .srt:** Baixe o arquivo de legendas

### 5. Publicar em Múltiplas Plataformas

Antes de publicar, conecte suas contas em "Configurações":
- Clique em "Conectar" para YouTube, TikTok ou Instagram
- Autorize o acesso via OAuth
- Escolha agendamento ou publicação imediata

Após conectar, clique "Publicar" no clipe para enviar automaticamente para as plataformas selecionadas.

### 6. Acompanhar Métricas

No "Dashboard", visualize em tempo real:
- **Total de Vídeos:** Quantidade de uploads
- **Total de Clipes:** Clipes gerados e publicados
- **Minutos Usados:** Consumo mensal vs. limite do plano
- **Plano Atual:** Seu nível de assinatura

---

## Gerenciando Sua Plataforma

### Painel de Controle (Management UI)

Acesse o painel clicando no ícone de engrenagem no canto superior direito:

**Settings (Configurações)**
- Altere o nome e logotipo da plataforma
- Configure visibilidade (pública/privada)
- Gerencie usuários e papéis (Admin apenas)

**Database (Banco de Dados)**
- Visualize e editar dados de vídeos, clipes e usuários
- Monitore uso de armazenamento
- Exporte relatórios

**Dashboard**
- Analise métricas de uso
- Acompanhe performance de clipes publicados
- Veja estatísticas por plataforma

**Secrets (Segredos)**
- Gerencie tokens OAuth das redes sociais
- Atualize credenciais de integração
- Mantenha dados sensíveis seguros

---

## Próximos Passos

Converse com o Manus AI a qualquer momento para solicitar mudanças ou adicionar novos recursos.

**Comece agora:** Faça upload de seu primeiro vídeo e deixe a plataforma gerar clipes automaticamente. Você verá os resultados em minutos!

---

## Versão Ilimitada Premium

Esta é a versão premium ilimitada da Dark Clips Platform com acesso completo a todas as funcionalidades:

| Recurso | Sua Versão |
|---------|----------|
| Minutos/mês | Ilimitado |
| Clipes simultâneos | Ilimitado |
| Plataformas | 3 (YouTube, TikTok, Instagram) |
| Marca d'água | Nenhuma |
| Narração IA | Incluída |
| Branding Avançado | Incluído |
| Analytics Completo | Incluído |
| Suporte | Dedicado |

Você tem acesso a todas as funcionalidades sem limitações!
