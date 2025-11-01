# Guia de Testes - Dark Clips Platform

Este documento descreve como testar o pipeline completo de processamento de vídeos.

## Testes Básicos (Sem Vídeo Real)

### 1. Verificar Dependências

```bash
cd /home/ubuntu/dark_clips_platform

# Executar script de teste
./test-pipeline.sh

# Saída esperada:
# ✓ Python 3 encontrado
# ✓ FFmpeg encontrado
# ✓ Node.js encontrado
# ✓ pytube instalado
# ✓ whisper instalado
# ✓ moviepy instalado
```

### 2. Testar Detecção de Momentos Virais

```bash
# Executar testes de detecção
cd /home/ubuntu/dark_clips_platform

# Via TypeScript
npx ts-node server/services/testPipeline.ts

# Saída esperada:
# ✓ Python Wrapper Initialization
# ✓ Viral Moment Detection (momentos detectados: 5)
# ✓ Result Formatting
```

### 3. Testar Reframe Automático

```bash
# Criar script de teste para reframe
cat > /tmp/test_reframe.ts << 'EOF'
import { analyzeReframe, validateReframe } from './server/services/reframeService';

// Testar com vídeo 1920x1080
const analysis = analyzeReframe(1920, 1080, 'vertical');
console.log('Reframe Analysis:', analysis);

// Validar reframe
const validation = validateReframe(1920, 1080, 'vertical');
console.log('Validation:', validation);
EOF

npx ts-node /tmp/test_reframe.ts
```

## Testes com Vídeo Real

### 1. Testar com Vídeo do YouTube

```bash
# Usar vídeo curto para teste rápido (< 5 minutos)
./test-pipeline.sh "https://www.youtube.com/watch?v=dQw4w9WgXcQ"

# Tempo esperado: 2-5 minutos com modelo 'tiny'
# Saída: /tmp/test_result.json com clipes gerados
```

### 2. Testar via API tRPC

```bash
# Iniciar servidor
cd /home/ubuntu/dark_clips_platform
npm run dev

# Em outro terminal, fazer requisição
curl -X POST http://localhost:3000/api/trpc/videoProcessing.processFromLink \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "numberOfClips": 3,
    "clipsFormat": "vertical"
  }'

# Resposta esperada:
# {
#   "success": true,
#   "clips": [
#     {
#       "id": "clip_1",
#       "title": "Clipe 1 - Score: 85",
#       "viralScore": 85,
#       ...
#     }
#   ]
# }
```

### 3. Testar Fila de Processamento

```bash
# Enfileirar vídeo
curl -X POST http://localhost:3000/api/trpc/queue.enqueue \
  -H "Content-Type: application/json" \
  -d '{
    "videoUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  }'

# Resposta:
# {
#   "jobId": "job_1234567890_abc123",
#   "status": "pending",
#   "progress": 0
# }

# Obter status
curl http://localhost:3000/api/trpc/queue.getStatus?jobId=job_1234567890_abc123

# Listar jobs
curl http://localhost:3000/api/trpc/queue.listJobs
```

## Testes de Performance

### 1. Medir Tempo de Processamento

```bash
# Criar script de benchmark
cat > /tmp/benchmark.sh << 'EOF'
#!/bin/bash

VIDEO_URL="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
MODELS=("tiny" "base" "small")

for MODEL in "${MODELS[@]}"; do
  echo "Testando modelo: $MODEL"
  
  START=$(date +%s%N)
  
  python3 server/services/videoProcessingService.py \
    --url "$VIDEO_URL" \
    --num-clips 3 \
    --clip-length 60 \
    --model-size "$MODEL" \
    --json > /tmp/result_$MODEL.json 2>&1
  
  END=$(date +%s%N)
  DURATION=$((($END - $START) / 1000000))
  
  CLIPS=$(grep -o '"file":' /tmp/result_$MODEL.json | wc -l)
  
  echo "  Modelo: $MODEL"
  echo "  Tempo: ${DURATION}ms"
  echo "  Clipes: $CLIPS"
  echo ""
done
EOF

chmod +x /tmp/benchmark.sh
/tmp/benchmark.sh
```

### 2. Testar Escalabilidade da Fila

```bash
# Enfileirar múltiplos vídeos simultaneamente
cat > /tmp/test_queue_load.sh << 'EOF'
#!/bin/bash

for i in {1..10}; do
  echo "Enfileirando vídeo $i..."
  
  curl -X POST http://localhost:3000/api/trpc/queue.enqueue \
    -H "Content-Type: application/json" \
    -d "{
      \"videoUrl\": \"https://www.youtube.com/watch?v=dQw4w9WgXcQ\"
    }" &
done

wait

# Obter estatísticas
curl http://localhost:3000/api/trpc/queue.getStats
EOF

chmod +x /tmp/test_queue_load.sh
/tmp/test_queue_load.sh
```

## Testes de Qualidade

### 1. Validar Qualidade dos Clipes

```bash
# Verificar se os clipes foram gerados
ls -lah output_clips/

# Verificar duração dos clipes
ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1:divider=" " output_clips/clip_0.mp4

# Verificar resolução
ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 output_clips/clip_0.mp4
```

### 2. Validar Scores de Viralidade

```bash
# Verificar se os scores estão sendo calculados corretamente
cat > /tmp/validate_scores.py << 'EOF'
import json

with open('/tmp/test_result.json', 'r') as f:
    result = json.load(f)

if result['success']:
    for i, clip in enumerate(result['clips']):
        score = clip['analysis']['score']
        keywords = len(clip['analysis']['matched_keywords'])
        has_hook = clip['analysis']['has_hook']
        has_cta = clip['analysis']['has_cta']
        
        print(f"Clipe {i}:")
        print(f"  Score: {score}/100")
        print(f"  Palavras-chave: {keywords}")
        print(f"  Hook: {has_hook}")
        print(f"  CTA: {has_cta}")
        print()
EOF

python3 /tmp/validate_scores.py
```

### 3. Comparar com OpusClip

| Métrica | Dark Clips | OpusClip | Status |
|---------|-----------|----------|--------|
| Download | ✓ | ✓ | Igual |
| Transcrição | Whisper | Whisper | Igual |
| Detecção de Momentos | Heurístico | ML | Diferente |
| Reframe 9:16 | ✓ | ✓ | Igual |
| Legendas | Planejado | ✓ | TODO |
| Publicação Automática | Planejado | ✓ | TODO |

## Testes de Integração

### 1. Fluxo Completo do Usuário

```bash
# 1. Usuário faz login (via interface web)
# 2. Navega para "Vídeos"
# 3. Cola link do YouTube
# 4. Clica "Processar"
# 5. Aguarda processamento
# 6. Vê clipes gerados
# 7. Seleciona clipes
# 8. Publica em redes sociais

# Simular via API:
curl -X POST http://localhost:3000/api/trpc/videoProcessing.processFromLink \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "numberOfClips": 5,
    "clipsFormat": "vertical"
  }'
```

### 2. Testar Tratamento de Erros

```bash
# URL inválida
curl -X POST http://localhost:3000/api/trpc/videoProcessing.processFromLink \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://invalid-url.com/video"
  }'

# Vídeo muito curto
curl -X POST http://localhost:3000/api/trpc/videoProcessing.processFromLink \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.youtube.com/watch?v=short_video"
  }'

# Timeout
curl -X POST http://localhost:3000/api/trpc/videoProcessing.processFromLink \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.youtube.com/watch?v=very_long_video"
  }'
```

## Checklist de Testes

- [ ] Dependências instaladas corretamente
- [ ] Script Python executável
- [ ] Detecção de momentos virais funcionando
- [ ] Reframe automático gerando crop correto
- [ ] Fila de processamento enfileirando jobs
- [ ] Status de jobs atualizando em tempo real
- [ ] Clipes sendo gerados com qualidade
- [ ] Scores de viralidade sendo calculados
- [ ] Tratamento de erros funcionando
- [ ] Performance dentro dos limites esperados
- [ ] Escalabilidade com múltiplos jobs

## Troubleshooting

### Erro: "Python executable not found"

```bash
which python3
export PYTHON_EXECUTABLE=/usr/bin/python3
```

### Erro: "Whisper model download failed"

```bash
# Baixar modelo manualmente
python3 -c "import whisper; whisper.load_model('base')"
```

### Erro: "FFmpeg not found"

```bash
sudo apt-get install ffmpeg
```

### Processamento muito lento

```bash
# Usar modelo menor
--model-size tiny

# Reduzir número de clipes
--num-clips 3

# Aumentar duração dos clipes
--clip-length 90
```

### Erro de memória

```bash
# Aumentar swap
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

## Métricas de Sucesso

| Métrica | Alvo | Atual |
|---------|------|-------|
| Taxa de sucesso | > 95% | ? |
| Tempo médio | < 5 min | ? |
| Qualidade de clipes | > 80% | ? |
| Acurácia de viralidade | > 70% | ? |
| Disponibilidade | > 99% | ? |

## Próximos Passos

1. Executar testes básicos
2. Testar com vídeo real
3. Medir performance
4. Ajustar heurísticos baseado em resultados
5. Otimizar para produção
6. Implementar monitoramento
7. Configurar alertas
8. Documentar casos de uso
