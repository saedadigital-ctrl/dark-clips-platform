#!/usr/bin/env python3
"""
Serviço de processamento de vídeos com Whisper e FFmpeg
Transcreve vídeos, detecta momentos virais e gera clipes
"""

import json
import sys
import argparse
import os
import subprocess
import tempfile
from pathlib import Path
from typing import Optional, Dict, List, Any
import re

# Verificar dependências
try:
    import whisper
except ImportError:
    print("[ERROR] Dependência não instalada: No module named 'whisper'")
    print("[ERROR] Execute: pip install openai-whisper")
    sys.exit(1)

try:
    from yt_dlp import YoutubeDL
except ImportError:
    try:
        from pytube import YouTube
    except ImportError:
        print("[ERROR] Dependência não instalada: No module named 'pytube' ou 'yt_dlp'")
        print("[ERROR] Execute: pip install pytube yt-dlp")
        sys.exit(1)


class VideoProcessor:
    """Processa vídeos com Whisper e FFmpeg"""
    
    # Palavras-chave para detecção de viralidade
    VIRAL_KEYWORDS = {
        "português": {
            "hook": ["segredo", "incrível", "curioso", "surpreendente", "atenção", "espera", "olha"],
            "emoção": ["amor", "ódio", "raiva", "feliz", "triste", "medo", "choque", "surpresa"],
            "valor": ["dica", "truque", "segredo", "hábito", "técnica", "método", "fórmula"],
            "cta": ["clique", "inscreva", "compartilhe", "comente", "deixa like", "segue"],
            "transição": ["então", "mas", "porém", "contudo", "entretanto", "além disso"],
        },
        "english": {
            "hook": ["secret", "amazing", "incredible", "wait", "look", "listen", "shocking"],
            "emoção": ["love", "hate", "angry", "happy", "sad", "fear", "shock", "surprise"],
            "valor": ["tip", "trick", "secret", "habit", "technique", "method", "formula"],
            "cta": ["click", "subscribe", "share", "comment", "like", "follow"],
            "transição": ["so", "but", "however", "yet", "moreover", "besides"],
        }
    }
    
    def __init__(self, work_dir: str = None):
        self.work_dir = Path(work_dir) if work_dir else Path(tempfile.gettempdir()) / f"video_processing_{os.getpid()}"
        self.work_dir.mkdir(parents=True, exist_ok=True)
        self.whisper_model = None
    
    def download_video(self, url: str) -> Optional[str]:
        """Baixar vídeo do YouTube ou outro serviço"""
        try:
            # Tentar com yt-dlp primeiro (mais robusto)
            try:
                from yt_dlp import YoutubeDL
                ydl_opts = {
                    'format': 'best[ext=mp4]',
                    'outtmpl': str(self.work_dir / '%(title)s.%(ext)s'),
                    'quiet': True,
                    'no_warnings': True,
                }
                with YoutubeDL(ydl_opts) as ydl:
                    info = ydl.extract_info(url, download=True)
                    return str(self.work_dir / f"{info['title']}.mp4")
            except ImportError:
                # Fallback para pytube
                from pytube import YouTube
                yt = YouTube(url)
                stream = yt.streams.get_highest_resolution()
                video_path = stream.download(output_path=str(self.work_dir))
                return video_path
        except Exception as e:
            print(f"[ERROR] Erro ao baixar vídeo: {e}", file=sys.stderr)
            return None
    
    def extract_audio(self, video_path: str) -> Optional[str]:
        """Extrair áudio do vídeo usando FFmpeg"""
        audio_path = self.work_dir / "audio.wav"
        try:
            cmd = [
                "ffmpeg",
                "-i", video_path,
                "-q:a", "9",
                "-n",  # Não sobrescrever
                str(audio_path)
            ]
            subprocess.run(cmd, capture_output=True, check=True, timeout=300)
            return str(audio_path)
        except subprocess.CalledProcessError as e:
            print(f"[ERROR] Erro ao extrair áudio: {e.stderr.decode()}", file=sys.stderr)
            return None
        except Exception as e:
            print(f"[ERROR] Erro ao extrair áudio: {e}", file=sys.stderr)
            return None
    
    def transcribe_audio(self, audio_path: str, model_size: str = "base") -> Optional[Dict[str, Any]]:
        """Transcrever áudio com Whisper"""
        try:
            if not self.whisper_model:
                print(f"[INFO] Carregando modelo Whisper '{model_size}'...", file=sys.stderr)
                self.whisper_model = whisper.load_model(model_size)
            
            print(f"[INFO] Transcrevendo áudio...", file=sys.stderr)
            result = self.whisper_model.transcribe(audio_path, language="pt")
            return result
        except Exception as e:
            print(f"[ERROR] Erro ao transcrever: {e}", file=sys.stderr)
            return None
    
    def detect_viral_moments(self, transcription: Dict[str, Any], num_clips: int = 5, clip_length: int = 60) -> List[Dict[str, Any]]:
        """Detectar momentos virais na transcrição"""
        clips = []
        segments = transcription.get("segments", [])
        
        if not segments:
            return clips
        
        # Calcular duração total do vídeo
        total_duration = segments[-1].get("end", 0) if segments else 0
        
        # Ajustar clip_length se vídeo for muito curto
        if total_duration > 0 and total_duration < clip_length:
            clip_length = max(10, int(total_duration * 0.8))  # 80% da duração ou mínimo 10s
            print(f"[INFO] Vídeo curto ({total_duration}s), ajustando clip_length para {clip_length}s", file=sys.stderr)
        
        # Calcular scores para cada segmento
        segment_scores = []
        for segment in segments:
            text = segment.get("text", "").lower()
            start = segment.get("start", 0)
            end = segment.get("end", 0)
            
            # Calcular score baseado em palavras-chave
            score = self._calculate_viral_score(text)
            
            # Se não encontrou palavras-chave, dar score base de 30
            if score == 0:
                score = 30.0
            
            segment_scores.append({
                "start": start,
                "end": end,
                "text": text,
                "score": score,
                "segment": segment
            })
        
        # Usar janela deslizante para encontrar melhores trechos
        best_clips = self._sliding_window_selection(segment_scores, num_clips, clip_length)
        
        # Se não encontrou clipes suficientes, dividir vídeo em partes iguais
        if len(best_clips) < num_clips and total_duration > 0:
            print(f"[INFO] Apenas {len(best_clips)} clipes detectados, gerando clipes adicionais por divisão", file=sys.stderr)
            best_clips = self._generate_fallback_clips(segments, num_clips, clip_length, total_duration)
        
        return best_clips
    
    def _calculate_viral_score(self, text: str) -> float:
        """Calcular score de viralidade para um texto"""
        score = 0.0
        keywords = self.VIRAL_KEYWORDS["português"]
        
        # Verificar palavras-chave por categoria
        for category, words in keywords.items():
            for word in words:
                if word in text:
                    if category == "hook":
                        score += 25
                    elif category == "emoção":
                        score += 20
                    elif category == "valor":
                        score += 15
                    elif category == "cta":
                        score += 30
                    elif category == "transição":
                        score += 10
        
        # Normalizar score (máximo 100)
        return min(score, 100.0)
    
    def _sliding_window_selection(self, segments: List[Dict], num_clips: int, clip_length: int) -> List[Dict[str, Any]]:
        """Selecionar melhores trechos usando janela deslizante"""
        if not segments:
            return []
        
        # Calcular score para cada janela
        windows = []
        for i in range(len(segments) - 1):
            window_start = segments[i]["start"]
            window_end = min(segments[i]["start"] + clip_length, segments[-1]["end"])
            
            # Encontrar todos os segmentos dentro da janela
            window_segments = [s for s in segments if s["start"] >= window_start and s["end"] <= window_end]
            
            if window_segments:
                avg_score = sum(s["score"] for s in window_segments) / len(window_segments)
                windows.append({
                    "start": window_start,
                    "end": window_end,
                    "duration": window_end - window_start,
                    "score": avg_score,
                    "segments": window_segments
                })
        
        # Ordenar por score e selecionar top N
        windows.sort(key=lambda x: x["score"], reverse=True)
        best_windows = windows[:num_clips]
        
        # Converter para formato de clip
        clips = []
        for i, window in enumerate(best_windows):
            clip_text = " ".join(s["text"] for s in window["segments"])
            
            clips.append({
                "id": f"clip_{i+1}",
                "start": round(window["start"], 2),
                "end": round(window["end"], 2),
                "duration": round(window["duration"], 2),
                "score": round(window["score"], 2),
                "title": f"Clipe {i+1} - Score {round(window['score'])}",
                "description": clip_text[:100] + "..." if len(clip_text) > 100 else clip_text,
                "patterns": self._extract_patterns(clip_text),
                "recommendations": self._get_recommendations(window["score"])
            })
        
        return clips
    
    def _generate_fallback_clips(self, segments: List[Dict], num_clips: int, clip_length: int, total_duration: float) -> List[Dict[str, Any]]:
        """Gerar clipes dividindo o vídeo em partes iguais (fallback)"""
        clips = []
        
        # Ajustar número de clipes se vídeo for muito curto
        max_possible_clips = max(1, int(total_duration / clip_length))
        actual_num_clips = min(num_clips, max_possible_clips)
        
        # Dividir vídeo em partes iguais
        clip_duration = total_duration / actual_num_clips
        
        for i in range(actual_num_clips):
            start = i * clip_duration
            end = min((i + 1) * clip_duration, total_duration)
            
            # Encontrar segmentos dentro desta janela
            window_segments = [s for s in segments if s.get("start", 0) >= start and s.get("end", 0) <= end]
            clip_text = " ".join(s.get("text", "") for s in window_segments)
            
            clips.append({
                "id": f"clip_{i+1}",
                "start": round(start, 2),
                "end": round(end, 2),
                "duration": round(end - start, 2),
                "score": 50.0,  # Score médio para clipes gerados automaticamente
                "title": f"Clipe {i+1}",
                "description": clip_text[:100] + "..." if len(clip_text) > 100 else clip_text,
                "patterns": self._extract_patterns(clip_text),
                "recommendations": ["Clipe gerado automaticamente", "Considere revisar e ajustar"]
            })
        
        return clips
    
    def _extract_patterns(self, text: str) -> List[str]:
        """Extrair padrões virais do texto"""
        patterns = []
        keywords = self.VIRAL_KEYWORDS["português"]
        
        for category, words in keywords.items():
            for word in words:
                if word in text.lower():
                    patterns.append(category.capitalize())
                    break
        
        return list(set(patterns))  # Remover duplicatas
    
    def _get_recommendations(self, score: float) -> List[str]:
        """Gerar recomendações baseado no score"""
        recommendations = []
        
        if score >= 80:
            recommendations.append("Excelente potencial viral! Considere publicar em primeiro lugar.")
        elif score >= 60:
            recommendations.append("Bom potencial viral. Adicione mais hooks para melhorar.")
        elif score >= 40:
            recommendations.append("Potencial moderado. Considere adicionar CTAs mais fortes.")
        else:
            recommendations.append("Score baixo. Tente adicionar mais elementos de engajamento.")
        
        return recommendations
    
    def cut_clip(self, video_path: str, start: float, end: float, output_path: str) -> bool:
        """Cortar clipe do vídeo usando FFmpeg"""
        try:
            cmd = [
                "ffmpeg",
                "-i", video_path,
                "-ss", str(start),
                "-to", str(end),
                "-c", "copy",
                "-n",  # Não sobrescrever
                output_path
            ]
            subprocess.run(cmd, capture_output=True, check=True, timeout=300)
            return True
        except subprocess.CalledProcessError as e:
            print(f"[ERROR] Erro ao cortar clipe: {e.stderr.decode()}", file=sys.stderr)
            return False
        except Exception as e:
            print(f"[ERROR] Erro ao cortar clipe: {e}", file=sys.stderr)
            return False
    
    def process(self, url: str, num_clips: int = 5, clip_length: int = 60, model_size: str = "base") -> Dict[str, Any]:
        """Processar vídeo completo"""
        print(f"[INFO] Iniciando processamento de {url}", file=sys.stderr)
        
        # Baixar vídeo
        print("[INFO] Baixando vídeo...", file=sys.stderr)
        video_path = self.download_video(url)
        if not video_path:
            return {"success": False, "error": "Falha ao baixar vídeo"}
        
        # Extrair áudio
        print("[INFO] Extraindo áudio...", file=sys.stderr)
        audio_path = self.extract_audio(video_path)
        if not audio_path:
            return {"success": False, "error": "Falha ao extrair áudio"}
        
        # Transcrever
        print("[INFO] Transcrevendo áudio...", file=sys.stderr)
        transcription = self.transcribe_audio(audio_path, model_size)
        if not transcription:
            return {"success": False, "error": "Falha ao transcrever áudio"}
        
        # Detectar momentos virais
        print("[INFO] Detectando momentos virais...", file=sys.stderr)
        clips = self.detect_viral_moments(transcription, num_clips, clip_length)
        
        # Cortar clipes
        print(f"[INFO] Cortando {len(clips)} clipes...", file=sys.stderr)
        clips_output = []
        for clip in clips:
            clip_file = self.work_dir / f"clip_{clip['id']}.mp4"
            if self.cut_clip(video_path, clip["start"], clip["end"], str(clip_file)):
                clips_output.append({
                    "file": str(clip_file),
                    "start": clip["start"],
                    "end": clip["end"],
                    "duration": clip["duration"],
                    "score": clip["score"],
                    "title": clip["title"],
                    "description": clip["description"],
                    "patterns": clip["patterns"],
                    "recommendations": clip["recommendations"],
                    "analysis": {
                        "score": clip["score"],
                        "keyword_count": len(clip["patterns"]),
                        "matched_keywords": clip["patterns"],
                        "has_hook": "Hook" in clip["patterns"],
                        "has_cta": "Cta" in clip["patterns"]
                    }
                })
        
        print(f"[INFO] Processamento concluído. {len(clips_output)} clipes gerados.", file=sys.stderr)
        
        return {
            "success": True,
            "url": url,
            "video_path": video_path,
            "transcription": transcription.get("text", ""),
            "clips": clips_output,
            "total_clips": len(clips_output),
            "work_dir": str(self.work_dir)
        }


def main():
    parser = argparse.ArgumentParser(description="Processar vídeos com Whisper e FFmpeg")
    parser.add_argument("--url", required=True, help="URL do vídeo")
    parser.add_argument("--num-clips", type=int, default=5, help="Número de clipes a gerar")
    parser.add_argument("--clip-length", type=int, default=60, help="Duração de cada clipe em segundos")
    parser.add_argument("--model-size", default="base", help="Tamanho do modelo Whisper")
    parser.add_argument("--work-dir", help="Diretório de trabalho")
    parser.add_argument("--json", action="store_true", help="Saída em JSON")
    
    args = parser.parse_args()
    
    processor = VideoProcessor(args.work_dir)
    result = processor.process(
        args.url,
        num_clips=args.num_clips,
        clip_length=args.clip_length,
        model_size=args.model_size
    )
    
    if args.json:
        print(json.dumps(result))
    else:
        print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
