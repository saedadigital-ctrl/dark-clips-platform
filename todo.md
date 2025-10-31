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
