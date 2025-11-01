import { transcribeAudio } from "../_core/voiceTranscription";

export interface TranscriptionSegment {
  text: string;
  startTime: number;
  endTime: number;
  confidence: number;
  isHook: boolean;
  hookType?: "question" | "statement" | "emotional" | "call-to-action";
  sentiment?: "positive" | "negative" | "neutral";
  emotion?: "excited" | "sad" | "calm" | "angry";
  keywords?: string[];
}

export interface AdvancedTranscription {
  fullText: string;
  segments: TranscriptionSegment[];
  hooks: TranscriptionSegment[];
  keywordDensity: Record<string, number>;
  sentimentCurve: Array<{ time: number; sentiment: number }>;
  emotionCurve: Array<{ time: number; emotion: string }>;
  language: string;
  duration: number;
  confidence: number;
}

/**
 * Transcreve áudio com detecção de hooks, sentimento e emoção
 */
export async function transcribeWithHookDetection(
  audioUrl: string,
  language?: string
): Promise<AdvancedTranscription> {
  try {
    console.log("[Transcription] Iniciando transcrição de:", audioUrl);

    // Transcrever áudio com Whisper
    const transcriptionResult = await transcribeAudio({
      audioUrl,
      language,
      prompt: "Detectar ganchos (hooks), perguntas, afirmações impactantes e mudanças de tom",
    });

    const fullText = (transcriptionResult as any).text || "";
    const segments = parseSegments((transcriptionResult as any).segments || []);

    // Detectar hooks
    const hooks = detectHooks(segments);

    // Analisar palavras-chave
    const keywordDensity = analyzeKeywords(fullText);

    // Analisar sentimento
    const sentimentCurve = analyzeSentiment(segments);

    // Analisar emoção
    const emotionCurve = analyzeEmotion(segments);

    console.log(`[Transcription] Transcrição concluída: ${segments.length} segmentos, ${hooks.length} hooks detectados`);

    return {
      fullText,
      segments,
      hooks,
      keywordDensity,
      sentimentCurve,
      emotionCurve,
      language: (transcriptionResult as any).language || "unknown",
      duration: ((transcriptionResult as any).segments)?.[((transcriptionResult as any).segments || []).length - 1]?.end || 0,
      confidence: 0.95, // Whisper tem alta confiança
    };
  } catch (error) {
    console.error("[Transcription] Erro ao transcrever:", error);
    throw new Error(`Falha na transcrição: ${error instanceof Error ? error.message : "erro desconhecido"}`);
  }
}

/**
 * Converte segmentos do Whisper em formato padronizado
 */
function parseSegments(whisperSegments: any[]): TranscriptionSegment[] {
  return whisperSegments.map((seg, idx) => ({
    text: seg.text || "",
    startTime: seg.start || 0,
    endTime: seg.end || 0,
    confidence: seg.confidence || 0.9,
    isHook: false, // Será preenchido por detectHooks()
    keywords: extractKeywords(seg.text || ""),
  }));
}

/**
 * Detecta "ganchos" (hooks) - perguntas, afirmações impactantes, mudanças de tom
 */
function detectHooks(segments: TranscriptionSegment[]): TranscriptionSegment[] {
  const hooks: TranscriptionSegment[] = [];

  // Padrões de hook
  const hookPatterns = {
    question: /\?$/, // Termina com ?
    exclamation: /!$/, // Termina com !
    imperative: /^(Veja|Escuta|Olha|Observe|Lembre-se|Saiba|Descubra|Aprenda|Entenda)/i,
    emotional: /(incrível|fantástico|espetacular|horrível|terrível|maravilhoso|perfeito)/i,
    callToAction: /(clique|compartilhe|inscreva|comente|visite|acesse|baixe|compre)/i,
  };

  segments.forEach((seg) => {
    const text = seg.text.trim();
    let hookType: TranscriptionSegment["hookType"] | undefined;

    if (hookPatterns.question.test(text)) {
      hookType = "question";
    } else if (hookPatterns.exclamation.test(text)) {
      hookType = "statement";
    } else if (hookPatterns.imperative.test(text)) {
      hookType = "statement";
    } else if (hookPatterns.emotional.test(text)) {
      hookType = "emotional";
    } else if (hookPatterns.callToAction.test(text)) {
      hookType = "call-to-action";
    }

    if (hookType) {
      seg.isHook = true;
      seg.hookType = hookType;
      hooks.push(seg);
    }
  });

  return hooks;
}

/**
 * Extrai palavras-chave do texto
 */
function extractKeywords(text: string): string[] {
  // Palavras comuns a ignorar
  const stopwords = new Set([
    "o", "a", "de", "do", "da", "e", "é", "em", "para", "com", "por", "que",
    "um", "uma", "os", "as", "dos", "das", "este", "esse", "aquele", "este",
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
  ]);

  const words = text.toLowerCase().split(/\s+/);
  return words.filter(
    (w) => w.length > 3 && !stopwords.has(w) && /^[a-záéíóúâêô]+$/.test(w)
  );
}

/**
 * Analisa densidade de palavras-chave
 */
function analyzeKeywords(text: string): Record<string, number> {
  const keywords = extractKeywords(text);
  const density: Record<string, number> = {};

  keywords.forEach((kw) => {
    density[kw] = (density[kw] || 0) + 1;
  });

  // Retornar top 20 palavras
  return Object.fromEntries(
    Object.entries(density)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 20)
  );
}

/**
 * Analisa sentimento ao longo do tempo
 */
function analyzeSentiment(segments: TranscriptionSegment[]): Array<{ time: number; sentiment: number }> {
  const sentimentKeywords = {
    positive: ["bom", "ótimo", "excelente", "maravilhoso", "incrível", "fantástico", "perfeito", "adorei", "amei"],
    negative: ["ruim", "péssimo", "horrível", "terrível", "pior", "odeio", "detesto", "frustrado"],
  };

  return segments.map((seg) => {
    const text = seg.text.toLowerCase();
    let sentiment = 0; // -1 (negativo) a 1 (positivo)

    sentimentKeywords.positive.forEach((word) => {
      if (text.includes(word)) sentiment += 0.2;
    });

    sentimentKeywords.negative.forEach((word) => {
      if (text.includes(word)) sentiment -= 0.2;
    });

    return {
      time: seg.startTime,
      sentiment: Math.max(-1, Math.min(1, sentiment)),
    };
  });
}

/**
 * Analisa emoção ao longo do tempo
 */
function analyzeEmotion(segments: TranscriptionSegment[]): Array<{ time: number; emotion: string }> {
  const emotionKeywords = {
    excited: ["eba", "uau", "wow", "incrível", "fantástico", "espetacular", "haha", "rsrs"],
    sad: ["triste", "deprimido", "infeliz", "chorando", "choro", "lágrimas"],
    calm: ["tranquilo", "relaxado", "calmo", "sereno", "pacífico"],
    angry: ["raiva", "furioso", "irritado", "bravo", "enfurecido"],
  };

  return segments.map((seg) => {
    const text = seg.text.toLowerCase();
    let emotion = "neutral";
    let maxScore = 0;

    Object.entries(emotionKeywords).forEach(([emo, keywords]) => {
      const score = keywords.filter((kw) => text.includes(kw)).length;
      if (score > maxScore) {
        maxScore = score;
        emotion = emo;
      }
    });

    return {
      time: seg.startTime,
      emotion,
    };
  });
}
