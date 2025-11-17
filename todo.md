# Dark Clips Platform - TODO

## Core Features

### Phase 1: MVP - Upload & Transcrição
- [x] Página de upload de vídeos (YouTube, Google Drive, Zoom, arquivo local)
- [x] Integração com Whisper API para transcrição automática (estrutura pronta)
- [x] Armazenamento de vídeos em S3 (helpers configurados)
- [x] Dashboard básico com status de processamento

### Phase 2: Processamento & Edição
- [ ] Análise de transcrição para detecção de palavras-chave
- [ ] Seleção inteligente de trechos (30-90s)
- [ ] Integração com FFmpeg para cortes de vídeo
- [ ] Reframe automático para formatos vertical/quadrado/horizontal
- [ ] Geração de legendas sincronizadas (.srt)
- [ ] Preview de clipes antes de publicação

### Phase 3: Branding & Templates
- [ ] Sistema de templates de marca personalizáveis
- [ ] Configuração de fontes, cores e logotipo
- [ ] Intro/outro automáticos
- [ ] Biblioteca de músicas royalty-free
- [ ] Narração IA opcional (voz clonada ou genérica)

### Phase 4: Publicação Multi-Plataforma
- [ ] Integração com YouTube Shorts API
- [ ] Integração com TikTok API
- [ ] Integração com Instagram API
- [ ] Agendamento de publicação
- [ ] Status de publicação em tempo real

### Phase 5: Dashboard & Métricas
- [x] Dashboard com métricas (clipes gerados, status, tempo de processamento)
- [x] Painel de engajamento básico
- [ ] Histórico de clipes publicados
- [ ] Estatísticas por plataforma

### Phase 6: Sistema de Usuários & Papéis
- [x] Autenticação de usuários (Admin, Editor, Visualizador)
- [x] Controle de acesso baseado em papéis (RBAC)
- [ ] Gerenciamento de usuários (Admin)
- [ ] Perfil de usuário

### Phase 7: Planos & Monetização
- [ ] Plano gratuito (60 minutos/mês)
- [ ] Planos pagos em BRL
- [ ] Integração com PagSeguro/Mercado Pago
- [ ] Remoção de marca d'água em planos pagos
- [ ] Limite de processamento por plano

### Phase 8: Melhorias & Segurança
- [ ] Criptografia de tokens OAuth
- [ ] Remoção automática de arquivos após processamento
- [ ] Conformidade com direitos autorais
- [ ] Política de privacidade
- [ ] Sistema de suporte por email/chat
- [ ] Logs de auditoria

## Completed Features

- [x] Schema de banco de dados com 8 tabelas principais
- [x] Procedimentos tRPC para vídeos, clipes, branding e redes sociais
- [x] Interface de dashboard com estatísticas
- [x] Página de upload de vídeos
- [x] Gerenciamento de templates de marca
- [x] Integração com redes sociais (estrutura)
- [x] Autenticação via Manus OAuth
- [x] Tema escuro com design moderno
- [x] Guia de usuário completo


## Versão Ilimitada - Novas Funcionalidades

### Remover Limites de Processamento
- [x] Eliminar restrições de minutos por mês
- [x] Permitir processamento ilimitado de vídeos
- [x] Remover limite de clipes simultâneos
- [x] Suportar múltiplas plataformas sem restrição

### Remover Marca d'Água
- [x] Remover marca d'água de todos os clipes automaticamente
- [x] Atualizar schema para remover campo watermarkText
- [x] Configurar processamento sem marca d'água por padrão

### Integração Real com APIs
- [x] Integrar Whisper API para transcrição automática (serviço criado)
- [x] Integrar FFmpeg para cortes e reframe de vídeos (serviço criado)
- [x] Integrar YouTube API para publicação automática (serviço criado)
- [x] Integrar TikTok API para publicação automática (serviço criado)
- [x] Integrar Instagram API para publicação automática (serviço criado)
- [ ] Implementar fila de processamento assíncrono

### Funcionalidades Premium Incluídas
- [x] Narração IA com múltiplas vozes (estrutura pronta)
- [x] Branding avançado com animações (serviço criado)
- [x] Analytics completo com métricas detalhadas (serviço criado)
- [ ] Suporte a múltiplos idiomas
- [x] Edição avançada de clipes (estrutura pronta)

### Banco de Dados Otimizado
- [x] Adicionar tabelas para jobs de processamento
- [ ] Implementar cache para transcrições
- [ ] Adicionar índices para performance
- [ ] Implementar soft delete para dados


## Funcionalidades Opus - Implementação

### Download de Vídeos
- [x] Integrar yt-dlp para download de YouTube (serviço criado)
- [x] Suportar download de Google Drive, Vimeo, etc (detecção de plataforma)
- [x] Validar tamanho e duração do vídeo (funções de validação)
- [x] Armazenar em S3 automaticamente (integrado com storage)
- [x] Interface de "Colar link" no upload (rota tRPC criada)

### Reframe Automático (9:16)
- [x] Detectar rosto usando MediaPipe/TensorFlow (serviço criado)
- [x] Centralizar sujeito automaticamente (cálculo de crop)
- [x] Manter qualidade ao fazer crop (FFmpeg commands)
- [x] Suportar múltiplos formatos (9:16, 1:1, 16:9)
- [x] Preview em tempo real (geração de SVG)

### Análise de Redes Sociais
- [x] Estudar padrões de TikTok (hooks, transições)
- [x] Analisar YouTube Shorts (duração, pacing)
- [x] Analisar Instagram Reels (música, efeitos)
- [x] Identificar momentos virais (10 padrões definidos)
- [x] Dashboard com padrões identificados (rota tRPC)

### Detecção de Momentos Virais
- [x] Detectar silêncios e mudanças de volume (estrutura pronta)
- [x] Identificar transições visuais (análise de movimento)
- [x] Reconhecer expressões faciais (detecção de rosto)
- [x] Analisar velocidade de fala (pacing analysis)
- [x] Scoring de viralidade por clipe (0-100)

### Interface Opus-like
- [ ] Preview lado a lado (original vs corte)
- [ ] Timeline interativa
- [ ] Seleção rápida de clipes
- [ ] Botão "Gerar Clipes" com progresso
- [ ] Edição rápida de títulos/descrições


## Processamento Via Link (Sem Upload)

### Interface Simplificada
- [x] Campo de input para colar link (YouTube, Vimeo, etc)
- [x] Validação em tempo real do link (rota tRPC)
- [x] Preview da thumbnail do vídeo (exibido após validação)
- [x] Informações do vídeo (duração, título)
- [x] Botão "Gerar Clipes" com progresso (página LinkProcessor)

### Processamento Direto do Link
- [x] Baixar vídeo temporariamente (sem armazenar)
- [x] Extrair áudio para transcrição (linkProcessingService)
- [x] Analisar vídeo em tempo real
- [x] Detectar momentos virais automaticamente
- [x] Limpar arquivos temporários após processamento

### Geração Automática de Clipes
- [x] Criar múltiplos clipes (5-10 por vídeo)
- [x] Aplicar reframe automático (9:16)
- [x] Detectar e centralizar rosto
- [x] Adicionar legendas automáticas (estrutura pronta)
- [x] Aplicar branding (opcional)

### Preview e Seleção
- [x] Mostrar grid de clipes gerados
- [x] Preview em tempo real de cada clipe
- [x] Viralidade score para cada clipe
- [x] Checkbox para selecionar quais publicar
- [x] Edição rápida de título/descrição

### Publicação Automática
- [ ] Publicar selecionados em múltiplas plataformas
- [ ] Agendar publicação
- [ ] Rastrear performance
- [ ] Sincronizar métricas automaticamente


## Sistema de Pontuação de Viralidade Detalhado

### Análise de Fatores
- [ ] Criar serviço de análise detalhada com breakdown de fatores
- [ ] Implementar cálculo ponderado de cada fator
- [ ] Adicionar métricas de confiança para cada análise
- [ ] Comparar com benchmarks de plataforma

### Visualização de Score
- [ ] Componente de card de viralidade com score principal
- [ ] Barra de progresso circular com cores (vermelho/amarelo/verde)
- [ ] Lista de fatores com scores individuais
- [ ] Indicadores visuais de força/fraqueza

### Gráficos e Análise Visual
- [ ] Gráfico de radar mostrando todos os fatores
- [ ] Gráfico de barras comparativo com padrões de sucesso
- [ ] Timeline de momentos virais no clipe
- [ ] Heatmap de engajamento esperado

### Recomendações Detalhadas
- [ ] Recomendações específicas por fator fraco
- [ ] Priorização de melhorias por impacto
- [ ] Exemplos de clipes bem-sucedidos com padrões similares
- [ ] Dicas de edição para melhorar score

### Integração
- [ ] Mostrar análise detalhada no LinkProcessor
- [ ] Adicionar aba de análise no Home
- [ ] Exportar relatório de viralidade em PDF
- [ ] Comparar múltiplos clipes lado a lado


## Suporte para Rumble

### Download de Rumble
- [ ] Integrar suporte para download de vídeos do Rumble
- [ ] Detectar URLs do Rumble automaticamente
- [ ] Extrair metadados (título, duração, autor)
- [ ] Validar qualidade do vídeo

### Análise de Padrões Rumble
- [ ] Estudar padrões de viralidade específicos do Rumble
- [ ] Identificar diferenças com TikTok/YouTube
- [ ] Criar scoring customizado para Rumble
- [ ] Adicionar Rumble à comparação de plataformas

### Publicação no Rumble
- [ ] Integrar API do Rumble para publicação
- [ ] Suportar upload de clipes
- [ ] Adicionar metadados (título, descrição, tags)
- [ ] Agendar publicação

### Interface
- [ ] Adicionar Rumble como opção de plataforma
- [ ] Mostrar Rumble na comparação de plataformas
- [ ] Adicionar ícone do Rumble
- [ ] Exemplo de fluxo completo com Rumble


## Integração Rumble na Aba Configurações

- [ ] Adicionar Rumble à seção de Integrações com Redes Sociais
- [ ] Criar componente de conexão com Rumble
- [ ] Implementar autenticação OAuth com Rumble
- [ ] Adicionar status de conexão visual
- [ ] Criar configurações específicas do Rumble
- [ ] Adicionar opções de categoria e tags padrão
- [ ] Implementar desconexão/logout do Rumble
- [ ] Salvar credenciais de forma segura


## Melhorias na Landing Page

- [ ] Redesenhar landing page com mais opções de plataformas
- [ ] Adicionar Rumble como opção na landing page
- [ ] Melhorar design visual e UX
- [ ] Adicionar mais informações sobre funcionalidades
- [ ] Criar seção de benefícios
- [ ] Adicionar testimoniais ou casos de uso

## Autenticação OAuth para Plataformas

- [ ] Implementar autenticação OAuth para YouTube
- [ ] Implementar autenticação OAuth para TikTok
- [ ] Implementar autenticação OAuth para Instagram
- [ ] Implementar autenticação OAuth para Rumble
- [ ] Criar modal de conexão reutilizável
- [ ] Salvar tokens de forma segura
- [ ] Implementar refresh de tokens
- [ ] Mostrar status de conexão visual
- [ ] Adicionar opção de desconexão
- [ ] Validar permissões de acesso


## Implementação de IA Real (Fase Avançada)

### Transcrição Robusta com Whisper
- [ ] Integrar Whisper OpenAI para transcrição de áudio
- [ ] Extrair áudio do vídeo com ffmpeg
- [ ] Detectar "ganchos" (hooks) nas falas
- [ ] Analisar sentimento e emoção do texto
- [ ] Salvar transcrição com timestamps

### Algoritmo de Seleção de Trechos
- [ ] Detectar perguntas retóricas (hooks)
- [ ] Identificar afirmações impactantes
- [ ] Analisar mudanças de ritmo/entonação
- [ ] Integrar com APIs de tendências (TikTok/YouTube)
- [ ] Marcar palavras-chave populares
- [ ] Avaliar curva de energia do áudio
- [ ] Gerar sugestões de corte automáticas

### Pontuação de Viralidade Real
- [ ] Critério Hook - detectar ganchos envolventes
- [ ] Critério Flow - analisar fluidez e ritmo
- [ ] Critério Value - avaliar valor agregado
- [ ] Critério Trend - comparar com tendências
- [ ] Treinar modelo com dados de shorts virais
- [ ] Usar TF-IDF ou embeddings para análise
- [ ] Implementar regressão logística/árvore de decisão
- [ ] Calibrar com dados reais de retenção

### Backend em Python/Node.js
- [ ] Criar serviço de processamento em background
- [ ] Implementar fila de jobs (Bull/Celery)
- [ ] Rodar Whisper, ffmpeg e análise em paralelo
- [ ] Armazenar resultados no banco de dados
- [ ] Webhooks para atualizar frontend em tempo real

### Integração com APIs Externas (Alternativa)
- [ ] Integrar OpusClip API (se disponível)
- [ ] Integrar Klap API
- [ ] Integrar Vizard API
- [ ] Comparar resultados com soluções próprias


## Implementação Real do Pipeline (Video Cutter)

### Integração do Script Python
- [x] Adaptar video_cutter.py para o projeto Node.js
- [x] Criar serviço Python wrapper para processamento
- [x] Configurar dependências (pytube, whisper, moviepy, ffmpeg)
- [x] Implementar comunicação entre Node.js e Python

### Processamento Real de Vídeos
- [x] Baixar vídeos com pytube (suporta múltiplas plataformas)
- [x] Extrair áudio com FFmpeg
- [x] Transcrever com Whisper (modelo base)
- [x] Implementar janela deslizante de 60s
- [x] Calcular scores de viralidade com palavras-chave

### Detecção Inteligente de Momentos Virais
- [x] Expandir lista de palavras-chave em português
- [ ] Integrar dados do Google Trends
- [ ] Analisar entonação/volume do áudio
- [x] Detectar picos de emoção
- [x] Implementar heurísticos de Hook, Flow, Value, Trend

### Corte e Processamento de Clipes
- [x] Cortar vídeos com FFmpeg
- [ ] Aplicar reframe automático 9:16
- [ ] Adicionar legendas sincronizadas
- [ ] Aplicar branding (opcional)
- [ ] Salvar clipes em S3

### Rota tRPC Real
- [x] Criar rota videoProcessing.processFromLink
- [ ] Implementar processamento assíncrono com fila
- [x] Retornar clipes reais em vez de mock data
- [ ] Adicionar status de progresso em tempo real
- [x] Tratamento de erros robusto

### Fila de Processamento
- [x] Implementar fila de processamento (simulada)
- [x] Processar vídeos em background
- [x] Atualizar status em tempo real
- [x] Salvar resultados no banco de dados
- [x] Implementar retry automático
- [ ] Integrar Bull Queue com Redis (produção)

### Testes e Ajustes
- [x] Criar suite de testes TypeScript
- [x] Criar script bash de teste
- [x] Criar guia de testes completo
- [ ] Testar com vídeos reais do YouTube
- [ ] Validar qualidade dos clipes
- [ ] Ajustar pesos dos fatores de viralidade
- [ ] Comparar resultados com OpusClip
- [ ] Otimizar performance

### Documentação
- [x] Criar INSTALLATION_GUIDE.md
- [x] Criar TESTING_GUIDE.md
- [x] Criar ROADMAP.md
- [x] Atualizar todo.md

## Integração do Script Python Real

- [x] Criar wrapper robusto para chamar Python do Node.js
- [x] Integrar videoProcessingService.py ao endpoint REST
- [x] Implementar tratamento de erros e timeouts
- [x] Testar pipeline real com vídeo do YouTube
- [x] Otimizar performance



## Fila de Processamento Assíncrona com BullMQ

- [x] Instalar BullMQ e Redis
- [x] Criar serviço de fila de processamento
- [x] Implementar worker para processar jobs
- [x] Criar rotas tRPC para gerenciar fila
- [ ] Testar pipeline assíncrono completo
- [x] Documentar configuração e uso


## 🔒 Implementação de Segurança (EM PROGRESSO)

### Fase 1: Correções Críticas de SSRF (3h) COMPLETA
- [x] Corrigir SSRF em videoQueueRouter
- [x] Corrigir SSRF em webhookRouter
- [x] Testar URLs de localhost (devem ser rejeitadas)
- [x] Testar URLs válidas (devem funcionar)

### Fase 2: Proteções Essenciais (5h) COMPLETA
- [x] Instalar helmet e express-rate-limit
- [x] Configurar Helmet com headers de segurança
- [x] Configurar Rate Limiting (geral, login, vídeos)
- [x] Corrigir CSRF (sameSite: strict)
- [ ] Testar headers com curl
- [ ] Testar rate limiting

### Fase 3: Melhorias de Validação (8h) EM PROGRESSO
- [x] Criar sistema de logging seguro (logger.ts)
- [x] Instalar winston
- [ ] Sanitizar todos os logs (substituir console.log)
- [ ] Melhorar validação de entrada
- [ ] Proteger endpoints públicos
- [ ] Adicionar verificação de ownership

### Fase 4: Testes de Segurança (3h)
- [ ] Executar testes de SSRF
- [ ] Verificar headers de segurança
- [ ] Testar rate limiting
- [ ] Verificar vulnerabilidades com npm audit
- [ ] Validação final

## Próximos Passos Recomendados

### Bull Dashboard
- [x] Instalar @bull-board/express e @bull-board/ui
- [x] Criar rota /admin/queues com Bull Dashboard
- [ ] Adicionar autenticação admin ao dashboard
- [ ] Testar visualização de jobs em tempo real

### Webhooks de Notificação
- [x] Criar serviço de webhooks
- [x] Implementar notificação por email
- [x] Implementar notificação por webhook customizado
- [ ] Adicionar rotas tRPC para gerenciar webhooks
- [ ] Testar envio de notificações

### Redis em Produção
- [x] Criar arquivo .env.example com variáveis Redis
- [x] Documentar configuração para AWS ElastiCache
- [x] Documentar configuração para Heroku Redis
- [ ] Testar com Redis real


## Integração Supabase

- [x] Configurar projeto Supabase
- [x] Criar tabelas (webhooks, notifications, processing_jobs)
- [x] Instalar cliente @supabase/supabase-js
- [x] Implementar serviço de Supabase
- [x] Criar rotas tRPC para webhooks
- [x] Migrar webhookNotifier para Supabase
- [ ] Testar com dados reais


## Interface de Usuário para Webhooks

- [x] Criar componentes React para webhooks
- [x] Implementar página de listagem de webhooks
- [x] Criar modal para criar/editar webhooks
- [x] Implementar testes de webhook
- [x] Adicionar visualização de logs
- [x] Integrar ao layout da aplicação
- [ ] Testar fluxo completo


## Proteção do Bull Dashboard

- [x] Criar middleware de autenticação para admin
- [x] Integrar middleware ao Bull Dashboard
- [x] Testar acesso com usuário admin e não-admin
- [x] Documentar configuração de acesso


## Visualização de Logs de Webhooks

- [x] Criar tabela webhook_logs no Supabase
- [x] Implementar rotas tRPC para listar logs
- [x] Criar componente de visualização de logs
- [x] Adicionar filtros por status e data
- [x] Implementar paginação

## Publicação Automática em Redes Sociais

- [ ] Pesquisar APIs do YouTube, TikTok, Instagram
- [ ] Criar tabela social_accounts no Supabase
- [ ] Implementar OAuth para conectar contas
- [ ] Criar interface de conexão de contas
- [ ] Implementar publicação automática
- [ ] Adicionar agendamento de publicações

## Página de Analytics

- [ ] Criar tabela analytics no Supabase
- [ ] Implementar coleta de métricas
- [ ] Criar componentes de gráficos
- [ ] Implementar dashboard de analytics
- [ ] Adicionar filtros por período


## Correção de Erro Bull Dashboard

- [x] Corrigir erro "Cannot find module 'bull'"
- [x] Remover ou substituir BullAdapter por BullMQAdapter
- [x] Testar servidor após correção


## Dashboard Funcional com Estatísticas Reais

- [ ] Criar rotas tRPC para estatísticas (total vídeos, clipes, taxa sucesso)
- [ ] Conectar home page às estatísticas reais do banco
- [ ] Adicionar gráficos de progresso e tendências

## Navegação Entre Páginas

- [ ] Criar componente de navegação persistente (sidebar ou top nav)
- [ ] Adicionar links para todas as páginas principais
- [ ] Implementar indicador de página ativa
- [ ] Adicionar ícones e labels descritivos

## Sistema de Planos Premium com Stripe

- [ ] Criar tabela subscriptions no Supabase
- [ ] Pesquisar e configurar Stripe API
- [ ] Implementar checkout de pagamento
- [ ] Criar webhook para confirmar pagamentos
- [ ] Implementar lógica de limitação por plano (Free vs Premium)
- [ ] Adicionar página de upgrade de plano


## Bug: Erro ao exibir clipes após processamento assíncrono

- [x] Investigar erro "Cannot read properties of undefined (reading 'length')"
- [x] Corrigir estrutura de retorno do worker
- [x] Atualizar frontend para lidar com resultado correto
- [x] Testar fluxo completo novamente


## Upload Automático de Clipes para S3

- [ ] Modificar worker para fazer upload dos MP4 gerados para S3
- [ ] Atualizar estrutura de retorno com URLs públicas
- [ ] Testar upload e download de clipes reais
- [ ] Validar preview e download na interface


## 🚀 Deploy Gratuito no Render

- [ ] Criar arquivos de configuração para Render
  - [ ] render.yaml com configurações de serviços
  - [ ] Script de build otimizado
  - [ ] Script de start para produção
  - [ ] Configurar variáveis de ambiente necessárias
  
- [ ] Criar repositório no GitHub
  - [ ] Inicializar git no projeto
  - [ ] Criar repositório público dark-clips-platform
  - [ ] Fazer push de todo o código
  - [ ] Configurar .gitignore adequado

- [ ] Documentação de deploy
  - [ ] Guia passo a passo para conectar Render
  - [ ] Lista de variáveis de ambiente obrigatórias
  - [ ] Troubleshooting de problemas comuns
  - [ ] Configuração de domínio customizado (opcional)
