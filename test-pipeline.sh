#!/bin/bash

# test-pipeline.sh
# Script para testar o pipeline completo de processamento de vídeos
# Uso: ./test-pipeline.sh [URL_DO_VIDEO]

set -e

echo "=========================================="
echo "Dark Clips Platform - Pipeline Test"
echo "=========================================="

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Função para imprimir com cor
print_status() {
  if [ $1 -eq 0 ]; then
    echo -e "${GREEN}✓ $2${NC}"
  else
    echo -e "${RED}✗ $2${NC}"
    exit 1
  fi
}

print_info() {
  echo -e "${YELLOW}ℹ $1${NC}"
}

# Verificar dependências
print_info "Verificando dependências..."

# Python
if ! command -v python3 &> /dev/null; then
  echo -e "${RED}✗ Python 3 não encontrado${NC}"
  exit 1
fi
print_status 0 "Python 3 encontrado: $(python3 --version)"

# FFmpeg
if ! command -v ffmpeg &> /dev/null; then
  echo -e "${RED}✗ FFmpeg não encontrado${NC}"
  exit 1
fi
print_status 0 "FFmpeg encontrado: $(ffmpeg -version | head -n1)"

# Node.js
if ! command -v node &> /dev/null; then
  echo -e "${RED}✗ Node.js não encontrado${NC}"
  exit 1
fi
print_status 0 "Node.js encontrado: $(node --version)"

# Verificar dependências Python
print_info "Verificando dependências Python..."

python3 -c "import pytube" 2>/dev/null
print_status $? "pytube instalado"

python3 -c "import whisper" 2>/dev/null
print_status $? "whisper instalado"

python3 -c "import moviepy" 2>/dev/null
print_status $? "moviepy instalado"

# Verificar arquivos do projeto
print_info "Verificando arquivos do projeto..."

[ -f "server/services/videoProcessingService.py" ]
print_status $? "videoProcessingService.py existe"

[ -f "server/services/pythonVideoProcessor.ts" ]
print_status $? "pythonVideoProcessor.ts existe"

[ -f "server/services/viralMomentDetector.ts" ]
print_status $? "viralMomentDetector.ts existe"

[ -f "server/services/reframeService.ts" ]
print_status $? "reframeService.ts existe"

# Testar script Python
print_info "Testando script Python..."

python3 server/services/videoProcessingService.py --help > /dev/null 2>&1
print_status $? "Script Python executável"

# Testar com vídeo real se fornecido
if [ -n "$1" ]; then
  print_info "Testando com vídeo real: $1"
  
  # Executar teste com timeout de 10 minutos
  timeout 600 python3 server/services/videoProcessingService.py \
    --url "$1" \
    --num-clips 3 \
    --clip-length 60 \
    --model-size tiny \
    --json > /tmp/test_result.json 2>&1
  
  if [ $? -eq 0 ]; then
    print_status 0 "Processamento concluído"
    
    # Verificar resultado
    if grep -q '"success": true' /tmp/test_result.json; then
      print_status 0 "Resultado bem-sucedido"
      
      # Contar clipes
      CLIP_COUNT=$(grep -o '"file":' /tmp/test_result.json | wc -l)
      print_info "Clipes gerados: $CLIP_COUNT"
      
      # Mostrar resultado
      echo ""
      echo "Resultado completo:"
      cat /tmp/test_result.json | python3 -m json.tool
    else
      echo -e "${RED}✗ Processamento falhou${NC}"
      cat /tmp/test_result.json
      exit 1
    fi
  else
    echo -e "${RED}✗ Timeout ou erro no processamento${NC}"
    cat /tmp/test_result.json
    exit 1
  fi
else
  print_info "Nenhum vídeo fornecido. Execute com URL para testar:"
  echo "  ./test-pipeline.sh 'https://www.youtube.com/watch?v=...'"
fi

echo ""
echo "=========================================="
echo -e "${GREEN}Testes concluídos com sucesso!${NC}"
echo "=========================================="
