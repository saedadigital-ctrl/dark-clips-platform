# Guia de Instalação - Dark Clips Platform (Pipeline Real)

Este documento descreve como instalar e usar o pipeline real de processamento de vídeos da Dark Clips Platform.

## Arquitetura

A plataforma usa uma arquitetura híbrida Node.js + Python:

- **Frontend**: React 19 + TypeScript + Tailwind CSS (navegador)
- **Backend Node.js**: Express + tRPC + MySQL (processamento de requisições)
- **Backend Python**: Whisper + FFmpeg + MoviePy (processamento de vídeos)

## Dependências do Sistema

### Node.js (Já instalado)

```bash
node --version  # v22.13.0 ou superior
npm --version   # ou pnpm
```

### Python 3.9+

```bash
python3 --version  # 3.9 ou superior
pip3 --version
```

### FFmpeg

Necessário para processamento de vídeos. Instale conforme seu sistema operacional:

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

**Windows:**
Baixe em https://ffmpeg.org/download.html ou use:
```bash
choco install ffmpeg
```

Verifique a instalação:
```bash
ffmpeg -version
```

## Instalação das Dependências Python

Instale as dependências necessárias para o pipeline de processamento:

```bash
# Criar ambiente virtual (recomendado)
python3 -m venv venv
source venv/bin/activate  # No Windows: venv\Scripts\activate

# Instalar dependências
pip install pytube moviepy openai-whisper

# Ou usando requirements.txt (se disponível)
pip install -r requirements.txt
```

### Dependências Detalhadas

| Pacote | Versão | Propósito |
|--------|--------|----------|
| pytube | >=15.0 | Download de vídeos do YouTube |
| moviepy | >=1.0.3 | Processamento e corte de vídeos |
| openai-whisper | >=20231117 | Transcrição de áudio com IA |

## Estrutura de Arquivos

```
server/
├── services/
│   ├── videoProcessingService.py    # Pipeline Python principal
│   ├── pythonVideoProcessor.ts      # Wrapper Node.js
│   ├── viralMomentDetector.ts       # Detecção de momentos virais
│   ├── advancedTranscriptionService.ts
│   ├── smartClipSelectionService.ts
│   └── viralityModelService.ts
├── routers/
│   └── videoProcessingRouter.ts     # Rotas tRPC
└── routers.ts                        # Integração com app router
```

## Uso

### Via Interface Web

1. **Acesse a plataforma**: http://localhost:3000
2. **Faça login** com sua conta Manus
3. **Navegue para "Vídeos"**
4. **Cole um link de vídeo** (YouTube, Vimeo, Google Drive, etc)
5. **Clique "Processar"**
6. **Aguarde o processamento** (pode levar 5-30 minutos dependendo do tamanho)
7. **Veja os clipes gerados** com scores de viralidade
8. **Selecione e publique** em múltiplas plataformas

### Via Linha de Comando (Teste)

```bash
# Processar um vídeo do YouTube
python3 server/services/videoProcessingService.py \
  --url "https://www.youtube.com/watch?v=dQw4w9WgXcQ" \
  --num-clips 5 \
  --clip-length 60 \
  --model-size base \
  --json

# Saída em JSON para integração
```

## Configuração

### Variáveis de Ambiente

Adicione ao seu `.env.local` ou variáveis de sistema:

```env
# Python paths (opcional)
PYTHON_EXECUTABLE=python3
PYTHON_SCRIPT_PATH=./server/services/videoProcessingService.py

# Processamento
VIDEO_PROCESSING_TIMEOUT=1800000  # 30 minutos em ms
VIDEO_CLIP_LENGTH=60              # Duração padrão em segundos
VIDEO_NUM_CLIPS=5                 # Número padrão de clipes
WHISPER_MODEL_SIZE=base           # tiny, base, small, medium, large

# Armazenamento
S3_BUCKET=dark-clips-platform
S3_REGION=us-east-1
```

### Configuração de Timeout

O processamento de vídeos pode levar tempo. Configure timeouts adequados:

```typescript
// Node.js
const timeoutMs = 30 * 60 * 1000; // 30 minutos

// Nginx (se usar proxy)
proxy_read_timeout 1800s;
proxy_connect_timeout 1800s;
```

## Fluxo de Processamento

```
1. Usuário cola link
   ↓
2. Validação de URL
   ↓
3. Download do vídeo (pytube)
   ↓
4. Extração de áudio (FFmpeg)
   ↓
5. Transcrição (Whisper)
   ↓
6. Detecção de momentos virais
   ↓
7. Seleção de segmentos
   ↓
8. Corte de clipes (MoviePy)
   ↓
9. Análise de viralidade
   ↓
10. Salvamento em banco de dados
   ↓
11. Retorno ao frontend
```

## Heurísticos de Viralidade

O sistema detecta 5 tipos de momentos virais:

### 1. Hooks (Ganchos)
- Primeiros 3-5 segundos que capturam atenção
- Palavras-chave: "você não vai acreditar", "espera aí", "incrível"
- Score: 85-95

### 2. Transições
- Mudanças de ritmo e tópico
- Indicadores: palavras de transição, mudança de comprimento de frase
- Score: 60-75

### 3. Picos Emocionais
- Momentos com forte emoção
- Palavras-chave: "fantástico", "surpresa", "urgente", "cuidado"
- Score: 70-90

### 4. Entrega de Valor
- Dicas, hacks, informação útil
- Palavras-chave: "dica", "tutorial", "como fazer", "método"
- Score: 60-80

### 5. Call-to-Action (CTA)
- Chamadas para engajamento
- Palavras-chave: "clique", "compartilhe", "inscreva", "comente"
- Score: 60-90

## Troubleshooting

### Erro: "Python executable not found"

```bash
# Verifique a instalação
which python3
python3 --version

# Configure o caminho correto nas variáveis de ambiente
export PYTHON_EXECUTABLE=/usr/bin/python3
```

### Erro: "FFmpeg not found"

```bash
# Verifique a instalação
which ffmpeg
ffmpeg -version

# Instale se necessário
sudo apt-get install ffmpeg  # Linux
brew install ffmpeg          # macOS
```

### Erro: "Whisper model download failed"

```bash
# Baixe o modelo manualmente
python3 -c "import whisper; whisper.load_model('base')"

# Ou configure cache
export FVCORE_CACHE=/path/to/cache
```

### Processamento muito lento

- Use modelo Whisper menor: `--model-size tiny` (mais rápido, menos preciso)
- Reduza duração dos clipes: `--clip-length 45`
- Reduza número de clipes: `--num-clips 3`

### Erro: "Out of memory"

- Reduza tamanho do modelo Whisper
- Processe vídeos menores
- Aumente swap do sistema

## Performance

### Tempos Típicos de Processamento

| Duração do Vídeo | Modelo Whisper | Tempo Total |
|------------------|----------------|-------------|
| 5 minutos | tiny | 2-3 min |
| 5 minutos | base | 5-7 min |
| 10 minutos | base | 10-15 min |
| 30 minutos | base | 30-45 min |
| 60 minutos | base | 60-90 min |

### Otimizações

1. **Use modelo Whisper menor** para vídeos longos
2. **Aumente clip_length** para reduzir número de análises
3. **Use GPU** se disponível (Whisper suporta CUDA)
4. **Processe em background** com fila de jobs

## Próximos Passos

1. **Implementar fila de processamento** (Bull Queue)
2. **Adicionar suporte a GPU** para Whisper
3. **Treinar modelo de viralidade** com dados reais
4. **Integrar com APIs de redes sociais** para publicação automática
5. **Adicionar monitoramento** de performance

## Suporte

Para problemas ou dúvidas:

1. Verifique os logs: `tail -f /tmp/video_processing.log`
2. Execute testes: `python3 server/services/videoProcessingService.py --help`
3. Consulte documentação: https://github.com/openai/whisper
4. Abra issue no repositório do projeto

## Licenças

- **OpenAI Whisper**: MIT License
- **MoviePy**: MIT License
- **pytube**: MIT License
- **FFmpeg**: GPL/LGPL

Certifique-se de estar em conformidade com as licenças ao usar em produção.
