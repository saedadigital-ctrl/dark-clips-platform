#!/usr/bin/env python3
"""
videoProcessingService.py
=========================

Serviço de processamento de vídeos que implementa o pipeline completo:
1. Download de vídeos (YouTube, Vimeo, Google Drive, etc)
2. Transcrição com Whisper
3. Detecção de momentos virais
4. Corte de clipes em 9:16
5. Análise de viralidade

Este serviço é chamado pelo backend Node.js via child_process.
"""

import argparse
import json
import os
import sys
import tempfile
import shutil
from pathlib import Path
from typing import List, Tuple, Dict, Any
import logging

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='[%(levelname)s] %(message)s'
)
logger = logging.getLogger(__name__)

try:
    from pytube import YouTube
    import whisper
    from moviepy.editor import VideoFileClip
except ImportError as e:
    logger.error(f"Dependência não instalada: {e}")
    logger.error("Execute: pip install pytube moviepy openai-whisper")
    sys.exit(1)

# Palavras-chave em português que indicam conteúdo viral
TRENDING_KEYWORDS = [
    # Emoção e surpresa
    "segredo", "incrível", "curioso", "não acredita", "surpreendente",
    "mistério", "fato", "descubra", "rapidamente", "você sabia",
    "wow", "uau", "impressionante", "espetacular", "fantástico",
    
    # Valor e educação
    "dica", "hack", "truque", "segredo", "técnica", "método",
    "aprenda", "tutorial", "passo a passo", "guia", "como fazer",
    
    # Ação e urgência
    "agora", "rápido", "imediatamente", "não perca", "urgente",
    "limite", "oferta", "exclusivo", "apenas", "último",
    
    # Emoção positiva
    "adorei", "amei", "perfeito", "melhor", "incrível", "maravilhoso",
    
    # Tendências e novidade
    "novo", "inédito", "primeira vez", "descoberta", "revelação",
    "ai", "inteligência artificial", "tecnologia", "inovação",
    
    # Engajamento
    "comente", "compartilhe", "inscreva", "clique", "visite",
    "tag", "mencione", "desafio", "participar",
]

# Palavras que indicam hooks (ganchos) fortes
HOOK_KEYWORDS = [
    "você não vai acreditar", "espera aí", "olha só", "vem cá",
    "escuta", "presta atenção", "sério?", "de verdade?",
    "você sabe", "você conhece", "você já", "você viu",
]

# Palavras que indicam call-to-action
CTA_KEYWORDS = [
    "clique", "compartilhe", "inscreva-se", "comente", "visite",
    "acesse", "baixe", "compre", "siga", "acompanhe",
]


def download_youtube_video(url: str, output_dir: str = ".") -> str:
    """
    Baixa o vídeo em maior resolução do YouTube.
    
    Args:
        url: URL do YouTube
        output_dir: Diretório para salvar o vídeo
        
    Returns:
        Caminho para o arquivo de vídeo baixado
    """
    logger.info(f"Baixando vídeo de {url}...")
    try:
        yt = YouTube(url)
        stream = yt.streams.filter(
            file_extension="mp4", 
            progressive=True
        ).order_by("resolution").desc().first()
        
        if not stream:
            raise RuntimeError("Nenhum stream de vídeo adequado encontrado")
        
        # Usar nome seguro para o arquivo
        filename = f"{yt.title.replace(' ', '_').replace('/', '_')}.mp4"
        filepath = stream.download(output_path=output_dir, filename=filename)
        logger.info(f"Vídeo baixado: {filepath}")
        return filepath
    except Exception as e:
        logger.error(f"Erro ao baixar vídeo: {e}")
        raise


def transcribe_audio(video_path: str, model_size: str = "base") -> Dict[str, Any]:
    """
    Transcreve o áudio do vídeo usando Whisper.
    
    Args:
        video_path: Caminho para o arquivo de vídeo
        model_size: Tamanho do modelo (tiny, base, small, medium, large)
        
    Returns:
        Dicionário com transcrição e segmentos
    """
    logger.info(f"Carregando modelo Whisper ({model_size})...")
    model = whisper.load_model(model_size)
    
    logger.info("Transcrevendo áudio... (pode levar alguns minutos)")
    result = model.transcribe(video_path, verbose=False)
    
    logger.info(f"Transcrição concluída: {len(result.get('segments', []))} segmentos")
    return result


def analyze_segment_virality(segment_text: str) -> Dict[str, Any]:
    """
    Analisa um segmento de texto para calcular score de viralidade.
    
    Returns:
        Dicionário com score e análise detalhada
    """
    lower_text = segment_text.lower()
    
    # Contar ocorrências de palavras-chave
    keyword_count = 0
    matched_keywords = []
    for kw in TRENDING_KEYWORDS:
        if kw in lower_text:
            keyword_count += 1
            matched_keywords.append(kw)
    
    # Detectar hooks
    has_hook = any(hook in lower_text for hook in HOOK_KEYWORDS)
    
    # Detectar CTA
    has_cta = any(cta in lower_text for cta in CTA_KEYWORDS)
    
    # Calcular score base (0-100)
    score = min(100, keyword_count * 10)  # Até 10 palavras-chave = 100 pontos
    
    # Bônus por hook
    if has_hook:
        score = min(100, score + 20)
    
    # Bônus por CTA
    if has_cta:
        score = min(100, score + 10)
    
    # Bônus por comprimento (30-90s é ideal)
    # Este cálculo será feito no contexto de janelas de tempo
    
    return {
        "score": score,
        "keyword_count": keyword_count,
        "matched_keywords": matched_keywords,
        "has_hook": has_hook,
        "has_cta": has_cta,
    }


def select_top_segments(
    transcription: Dict[str, Any],
    clip_length: int = 60,
    num_clips: int = 5
) -> List[Tuple[float, float, int, Dict[str, Any]]]:
    """
    Seleciona os melhores segmentos usando janela deslizante.
    
    Args:
        transcription: Resultado da transcrição
        clip_length: Duração de cada clipe em segundos
        num_clips: Número de clipes a retornar
        
    Returns:
        Lista de tuplas (start_time, end_time, score, analysis)
    """
    logger.info(f"Selecionando {num_clips} melhores segmentos...")
    
    segments = transcription.get("segments", [])
    total_duration = transcription.get("duration", 0)
    
    if not segments:
        logger.warning("Nenhum segmento encontrado na transcrição")
        return []
    
    windows = []
    start = 0.0
    
    # Deslizar janela sobre a transcrição
    while start < total_duration:
        end = min(start + clip_length, total_duration)
        
        # Coletar texto dentro da janela
        window_text = ""
        for seg in segments:
            seg_start = seg.get("start", 0)
            seg_end = seg.get("end", 0)
            seg_text = seg.get("text", "")
            
            # Verificar sobreposição
            if seg_end <= start or seg_start >= end:
                continue
            
            window_text += " " + seg_text
        
        # Analisar viralidade da janela
        analysis = analyze_segment_virality(window_text)
        score = analysis["score"]
        
        windows.append((start, end, score, analysis))
        start += clip_length
    
    # Ordenar por score (descendente) e depois por tempo (ascendente)
    windows.sort(key=lambda x: (-x[2], x[0]))
    
    logger.info(f"Encontrados {len(windows)} segmentos, selecionando top {num_clips}")
    return windows[:num_clips]


def cut_clips(
    video_path: str,
    segments: List[Tuple[float, float, int, Dict[str, Any]]],
    output_dir: str = "output_clips"
) -> List[Dict[str, Any]]:
    """
    Corta os segmentos do vídeo e salva como clipes.
    
    Args:
        video_path: Caminho para o vídeo original
        segments: Lista de segmentos a cortar
        output_dir: Diretório para salvar os clipes
        
    Returns:
        Lista de dicionários com informações dos clipes
    """
    logger.info(f"Cortando {len(segments)} clipes...")
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    clips = []
    
    try:
        with VideoFileClip(video_path) as video:
            for idx, (start, end, score, analysis) in enumerate(segments):
                logger.info(f"Cortando clipe {idx + 1}/{len(segments)} ({start:.1f}s - {end:.1f}s)...")
                
                subclip = video.subclip(start, end)
                outfile = os.path.join(output_dir, f"clip_{idx}.mp4")
                
                # Salvar com codec otimizado
                subclip.write_videofile(
                    outfile,
                    codec="libx264",
                    audio_codec="aac",
                    temp_audiofile="temp-audio.m4a",
                    remove_temp=True,
                    verbose=False,
                    logger=None,
                )
                
                clips.append({
                    "file": outfile,
                    "start": start,
                    "end": end,
                    "duration": end - start,
                    "score": score,
                    "analysis": analysis,
                })
                
                logger.info(f"Clipe {idx + 1} salvo: {outfile}")
    
    except Exception as e:
        logger.error(f"Erro ao cortar clipes: {e}")
        raise
    
    return clips


def process_video(
    url: str,
    num_clips: int = 5,
    clip_length: int = 60,
    model_size: str = "base",
    work_dir: str = None
) -> Dict[str, Any]:
    """
    Pipeline completo de processamento de vídeo.
    
    Args:
        url: URL do vídeo
        num_clips: Número de clipes a gerar
        clip_length: Duração de cada clipe em segundos
        model_size: Tamanho do modelo Whisper
        work_dir: Diretório de trabalho (temporário se None)
        
    Returns:
        Dicionário com resultados do processamento
    """
    # Usar diretório temporário se não especificado
    if work_dir is None:
        work_dir = tempfile.mkdtemp(prefix="video_processing_")
        cleanup_on_exit = True
    else:
        cleanup_on_exit = False
    
    try:
        logger.info(f"Iniciando processamento de {url}")
        logger.info(f"Diretório de trabalho: {work_dir}")
        
        # 1. Baixar vídeo
        video_path = download_youtube_video(url, output_dir=work_dir)
        
        # 2. Transcrever
        transcription = transcribe_audio(video_path, model_size=model_size)
        
        # 3. Selecionar segmentos
        segments = select_top_segments(
            transcription,
            clip_length=clip_length,
            num_clips=num_clips
        )
        
        # 4. Cortar clipes
        output_dir = os.path.join(work_dir, "output_clips")
        clips = cut_clips(video_path, segments, output_dir=output_dir)
        
        # 5. Preparar resultado
        result = {
            "success": True,
            "url": url,
            "video_path": video_path,
            "transcription": transcription.get("text", ""),
            "clips": clips,
            "total_clips": len(clips),
            "work_dir": work_dir,
        }
        
        logger.info(f"Processamento concluído com sucesso: {len(clips)} clipes gerados")
        return result
    
    except Exception as e:
        logger.error(f"Erro no processamento: {e}")
        return {
            "success": False,
            "error": str(e),
            "work_dir": work_dir,
        }
    
    finally:
        # Limpar arquivos temporários se necessário
        if cleanup_on_exit and os.path.exists(work_dir):
            logger.info(f"Limpando diretório temporário: {work_dir}")
            shutil.rmtree(work_dir, ignore_errors=True)


def main():
    """Interface de linha de comando para o serviço."""
    parser = argparse.ArgumentParser(
        description="Processador de vídeos com Whisper e FFmpeg"
    )
    parser.add_argument("--url", required=True, help="URL do vídeo (YouTube, etc)")
    parser.add_argument("--num-clips", type=int, default=5, help="Número de clipes")
    parser.add_argument("--clip-length", type=int, default=60, help="Duração de cada clipe (s)")
    parser.add_argument("--model-size", default="base", help="Tamanho do modelo Whisper")
    parser.add_argument("--work-dir", help="Diretório de trabalho")
    parser.add_argument("--json", action="store_true", help="Saída em JSON")
    
    args = parser.parse_args()
    
    result = process_video(
        url=args.url,
        num_clips=args.num_clips,
        clip_length=args.clip_length,
        model_size=args.model_size,
        work_dir=args.work_dir,
    )
    
    if args.json:
        # Saída em JSON para integração com Node.js
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        # Saída legível
        if result["success"]:
            print(f"\n✓ Processamento concluído com sucesso!")
            print(f"  Clipes gerados: {result['total_clips']}")
            for i, clip in enumerate(result["clips"]):
                print(f"  - {clip['file']} (score: {clip['score']})")
        else:
            print(f"\n✗ Erro: {result['error']}")
            sys.exit(1)


if __name__ == "__main__":
    main()
