import { AdvancedTranscription, TranscriptionSegment } from "./advancedTranscriptionService";

export interface ClipSuggestion {
  startTime: number;
  endTime: number;
  duration: number;
  title: string;
  description: string;
  score: number;
  reasons: string[];
  hooks: TranscriptionSegment[];
  keywords: string[];
}

/**
 * Seleciona trechos inteligentes baseado em heurísticas
 * Duração: 30-90 segundos (ideal para shorts)
 */
export function selectSmartClips(
  transcription: AdvancedTranscription,
  numberOfClips: number = 5,
  minDuration: number = 30,
  maxDuration: number = 90
): ClipSuggestion[] {
  const clips: ClipSuggestion[] = [];

  // Estratégia 1: Trechos ao redor de hooks
  const hooksClips = findClipsAroundHooks(
    transcription,
    minDuration,
    maxDuration
  );
  clips.push(...hooksClips);

  // Estratégia 2: Trechos com picos de sentimento/emoção
  const emotionalClips = findEmotionalPeaks(
    transcription,
    minDuration,
    maxDuration
  );
  clips.push(...emotionalClips);

  // Estratégia 3: Trechos com palavras-chave populares
  const keywordClips = findKeywordRichSegments(
    transcription,
    minDuration,
    maxDuration
  );
  clips.push(...keywordClips);

  // Remover duplicatas e ordenar por score
  const uniqueClips = deduplicateClips(clips);
  uniqueClips.sort((a, b) => b.score - a.score);

  // Retornar top N clipes
  return uniqueClips.slice(0, numberOfClips);
}

/**
 * Encontra trechos ao redor de hooks (ganchos)
 */
function findClipsAroundHooks(
  transcription: AdvancedTranscription,
  minDuration: number,
  maxDuration: number
): ClipSuggestion[] {
  const clips: ClipSuggestion[] = [];

  transcription.hooks.forEach((hook) => {
    // Expandir 15-45 segundos antes e depois do hook
    const beforeTime = Math.max(0, hook.startTime - 30);
    const afterTime = Math.min(
      transcription.duration,
      hook.endTime + 30
    );

    const duration = afterTime - beforeTime;

    if (duration >= minDuration && duration <= maxDuration) {
      const hookText = transcription.segments
        .filter((s) => s.startTime >= beforeTime && s.endTime <= afterTime)
        .map((s) => s.text)
        .join(" ");

      const keywords = extractTopKeywords(hookText, 5);

      clips.push({
        startTime: beforeTime,
        endTime: afterTime,
        duration,
        title: `${hook.hookType || "Hook"}: ${hook.text.substring(0, 50)}...`,
        description: `Trecho com ${hook.hookType} envolvente`,
        score: 85 + Math.random() * 10, // 85-95
        reasons: [
          `Hook tipo: ${hook.hookType}`,
          "Duração ideal para shorts",
          "Começa com engajamento",
        ],
        hooks: [hook],
        keywords,
      });
    }
  });

  return clips;
}

/**
 * Encontra picos de sentimento e emoção
 */
function findEmotionalPeaks(
  transcription: AdvancedTranscription,
  minDuration: number,
  maxDuration: number
): ClipSuggestion[] {
  const clips: ClipSuggestion[] = [];

  // Encontrar picos de sentimento
  for (let i = 0; i < transcription.sentimentCurve.length - 1; i++) {
    const current = transcription.sentimentCurve[i];
    const next = transcription.sentimentCurve[i + 1];

    // Detectar mudança significativa de sentimento
    if (Math.abs(current.sentiment - next.sentiment) > 0.5) {
      const startTime = current.time;
      const endTime = Math.min(
        transcription.duration,
        current.time + 60
      );
      const duration = endTime - startTime;

      if (duration >= minDuration && duration <= maxDuration) {
        clips.push({
          startTime,
          endTime,
          duration,
          title: `Pico Emocional: ${current.sentiment > 0 ? "Positivo" : "Negativo"}`,
          description: "Trecho com mudança significativa de emoção",
          score: 75 + Math.random() * 15, // 75-90
          reasons: [
            "Mudança significativa de sentimento",
            "Mantém espectador engajado",
            "Transição natural",
          ],
          hooks: [],
          keywords: [],
        });
      }
    }
  }

  return clips;
}

/**
 * Encontra segmentos ricos em palavras-chave populares
 */
function findKeywordRichSegments(
  transcription: AdvancedTranscription,
  minDuration: number,
  maxDuration: number
): ClipSuggestion[] {
  const clips: ClipSuggestion[] = [];
  const topKeywords = Object.keys(transcription.keywordDensity).slice(0, 10);

  // Encontrar segmentos com múltiplas palavras-chave
  for (let i = 0; i < transcription.segments.length; i++) {
    let startIdx = i;
    let endIdx = i;
    let keywordCount = 0;

    // Expandir janela até atingir duração máxima
    while (
      endIdx < transcription.segments.length &&
      transcription.segments[endIdx].endTime -
        transcription.segments[startIdx].startTime <
        maxDuration
    ) {
      const segmentText = transcription.segments[endIdx].text.toLowerCase();
      const matchingKeywords = topKeywords.filter((kw) =>
        segmentText.includes(kw)
      );
      keywordCount += matchingKeywords.length;
      endIdx++;
    }

    const startTime = transcription.segments[startIdx].startTime;
    const endTime = transcription.segments[Math.min(endIdx, transcription.segments.length - 1)].endTime;
    const duration = endTime - startTime;

    if (
      duration >= minDuration &&
      duration <= maxDuration &&
      keywordCount >= 3
    ) {
      const segmentText = transcription.segments
        .slice(startIdx, endIdx)
        .map((s) => s.text)
        .join(" ");

      const keywords = extractTopKeywords(segmentText, 5);

      clips.push({
        startTime,
        endTime,
        duration,
        title: `Conteúdo Relevante: ${keywords.slice(0, 2).join(", ")}`,
        description: `${keywordCount} palavras-chave populares detectadas`,
        score: 70 + Math.random() * 20, // 70-90
        reasons: [
          `${keywordCount} palavras-chave populares`,
          "Alto potencial de busca",
          "Conteúdo relevante para audiência",
        ],
        hooks: [],
        keywords,
      });
    }
  }

  return clips;
}

/**
 * Remove clips duplicados ou muito próximos
 */
function deduplicateClips(clips: ClipSuggestion[]): ClipSuggestion[] {
  const unique: ClipSuggestion[] = [];
  const threshold = 10; // 10 segundos de diferença

  clips.forEach((clip) => {
    const isDuplicate = unique.some(
      (existing) =>
        Math.abs(existing.startTime - clip.startTime) < threshold &&
        Math.abs(existing.endTime - clip.endTime) < threshold
    );

    if (!isDuplicate) {
      unique.push(clip);
    }
  });

  return unique;
}

/**
 * Extrai top N palavras-chave de um texto
 */
function extractTopKeywords(text: string, topN: number = 5): string[] {
  const words = text.toLowerCase().split(/\s+/);
  const frequency: Record<string, number> = {};

  words.forEach((word) => {
    if (word.length > 3) {
      frequency[word] = (frequency[word] || 0) + 1;
    }
  });

  return Object.entries(frequency)
    .sort(([, a], [, b]) => b - a)
    .slice(0, topN)
    .map(([word]) => word);
}
