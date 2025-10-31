import { transcribeAudio } from "../_core/voiceTranscription";
import { updateVideoTranscription } from "../db";

/**
 * Serviço de transcrição usando Whisper API
 * Integra transcrição automática de áudio para vídeos
 */

export interface TranscriptionResult {
  text: string;
  language: string;
  duration: number;
  segments: Array<{
    id: number;
    seek: number;
    start: number;
    end: number;
    text: string;
    tokens: number[];
    temperature: number;
    avg_logprob: number;
    compression_ratio: number;
    no_speech_prob: number;
  }>;
}

/**
 * Transcrever áudio de um vídeo
 * @param videoUrl URL do vídeo no S3
 * @param videoId ID do vídeo no banco de dados
 * @param language Idioma opcional para melhorar precisão
 */
export async function transcribeVideo(
  videoUrl: string,
  videoId: number,
  language?: string
): Promise<TranscriptionResult> {
  try {
    console.log(`[Transcription] Iniciando transcrição para vídeo ${videoId}`);

    const result = await transcribeAudio({
      audioUrl: videoUrl,
      language,
      prompt: "Transcrever com precisão, mantendo pontuação e formatação",
    });

    // Verificar se houve erro
    if ("error" in result) {
      throw new Error(`Transcrição falhou: ${result.error}`);
    }

    // Atualizar banco de dados com transcrição completa
    await updateVideoTranscription(videoId, result.text || "", "completed");

    console.log(`[Transcription] Transcrição concluída para vídeo ${videoId}`);

    return result as TranscriptionResult;
  } catch (error) {
    console.error(`[Transcription] Erro ao transcrever vídeo ${videoId}:`, error);
    await updateVideoTranscription(videoId, "", "failed");
    throw error;
  }
}

/**
 * Detectar momentos relevantes na transcrição para criar clipes
 * Usa análise de palavras-chave, pontuação e estrutura
 */
export function detectClipMoments(
  transcription: string,
  segments: Array<{ start: number; end: number; text: string }>,
  minDuration: number = 30,
  maxDuration: number = 90
): Array<{ start: number; duration: number; score: number }> {
  const moments: Array<{ start: number; duration: number; score: number }> = [];

  // Palavras-chave que indicam momentos interessantes
  const keywords = [
    "importante",
    "incrível",
    "surpreendente",
    "atenção",
    "escuta",
    "veja",
    "olha",
    "perceba",
    "observe",
    "resultado",
    "transformação",
    "mudança",
    "impacto",
    "sucesso",
    "falha",
    "erro",
    "problema",
    "solução",
    "dica",
    "segredo",
  ];

  // Analisar cada segmento
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const text = segment.text.toLowerCase();

    // Calcular score baseado em palavras-chave
    let score = 0;
    keywords.forEach((keyword) => {
      if (text.includes(keyword)) {
        score += 1;
      }
    });

    // Bonus para pontuação exclamativa
    if (segment.text.includes("!")) {
      score += 2;
    }

    // Bonus para perguntas
    if (segment.text.includes("?")) {
      score += 1;
    }

    // Se tem score relevante, procurar por um intervalo de tempo apropriado
    if (score > 0) {
      // Procurar por um intervalo que comece neste segmento
      let endIdx = i;
      let duration = segment.end - segment.start;

      // Expandir até atingir duração mínima
      while (endIdx < segments.length && duration < minDuration) {
        endIdx++;
        if (endIdx < segments.length) {
          duration = segments[endIdx].end - segment.start;
        }
      }

      // Não exceder duração máxima
      while (endIdx > i && duration > maxDuration) {
        endIdx--;
        if (endIdx >= i) {
          duration = segments[endIdx].end - segment.start;
        }
      }

      if (duration >= minDuration && duration <= maxDuration) {
        moments.push({
          start: segment.start,
          duration: Math.round(duration),
          score,
        });
      }
    }
  }

  // Remover momentos duplicados (muito próximos)
  const filtered = moments.filter((moment, idx) => {
    if (idx === 0) return true;
    const prev = moments[idx - 1];
    return moment.start - prev.start > 15; // Mínimo 15 segundos de diferença
  });

  // Ordenar por score (descendente)
  return filtered.sort((a, b) => b.score - a.score);
}

/**
 * Extrair segmentos de tempo da transcrição
 */
export function extractSegments(
  segments: any[]
): Array<{ start: number; end: number; text: string }> {
  return segments.map((seg) => ({
    start: seg.start,
    end: seg.end,
    text: seg.text,
  }));
}
