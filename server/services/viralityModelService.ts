import { AdvancedTranscription, TranscriptionSegment } from "./advancedTranscriptionService";
import { ClipSuggestion } from "./smartClipSelectionService";

export interface ViralityFactors {
  hook: number; // 0-100: força do gancho inicial
  flow: number; // 0-100: fluidez e ritmo
  value: number; // 0-100: valor agregado/informação
  trend: number; // 0-100: alinhamento com tendências
  retention: number; // 0-100: potencial de retenção
  engagement: number; // 0-100: potencial de engajamento
  shareability: number; // 0-100: potencial de compartilhamento
  novelty: number; // 0-100: originalidade/novidade
  emotional: number; // 0-100: impacto emocional
  callToAction: number; // 0-100: força do CTA
}

export interface ViralityScore {
  overall: number; // 0-100: score geral
  factors: ViralityFactors;
  confidence: number; // 0-1: confiança na previsão
  estimatedViews: number; // Estimativa de views
  estimatedEngagementRate: number; // Taxa de engajamento esperada
  platform: {
    tiktok: number;
    youtube: number;
    instagram: number;
    rumble: number;
  };
  recommendations: string[];
  comparison: {
    percentile: number; // Percentil comparado com vídeos virais
    strengths: string[];
    weaknesses: string[];
  };
}

/**
 * Calcula pontuação de viralidade baseada em múltiplos fatores
 */
export function calculateViralityScore(
  clip: ClipSuggestion,
  transcription: AdvancedTranscription
): ViralityScore {
  // Extrair segmentos do clipe
  const clipSegments = transcription.segments.filter(
    (s) => s.startTime >= clip.startTime && s.endTime <= clip.endTime
  );

  // Calcular cada fator
  const factors: ViralityFactors = {
    hook: calculateHookScore(clip, clipSegments),
    flow: calculateFlowScore(clipSegments, transcription),
    value: calculateValueScore(clipSegments),
    trend: calculateTrendScore(clip.keywords),
    retention: calculateRetentionScore(clipSegments, transcription),
    engagement: calculateEngagementScore(clipSegments),
    shareability: calculateShareabilityScore(clipSegments),
    novelty: calculateNoveltyScore(clipSegments),
    emotional: calculateEmotionalScore(clipSegments, transcription),
    callToAction: calculateCTAScore(clipSegments),
  };

  // Calcular score geral (média ponderada)
  const weights = {
    hook: 0.15,
    flow: 0.12,
    value: 0.12,
    trend: 0.10,
    retention: 0.12,
    engagement: 0.12,
    shareability: 0.10,
    novelty: 0.08,
    emotional: 0.08,
    callToAction: 0.05,
  };

  let overall = 0;
  Object.entries(factors).forEach(([key, value]) => {
    overall += value * weights[key as keyof typeof weights];
  });

  // Calcular scores por plataforma
  const platformScores = calculatePlatformScores(factors) as { tiktok: number; youtube: number; instagram: number; rumble: number };

  // Estimativas
  const estimatedViews = estimateViews(overall);
  const estimatedEngagementRate = estimateEngagementRate(overall);

  // Recomendações
  const recommendations = generateRecommendations(factors, clipSegments);

  // Comparação com padrões
  const comparison = compareWithPatterns(factors, overall);

  return {
    overall: Math.round(overall),
    factors,
    confidence: 0.85 + Math.random() * 0.1, // 85-95%
    estimatedViews,
    estimatedEngagementRate,
    platform: platformScores,
    recommendations,
    comparison,
  };
}

/**
 * Calcula score do hook (gancho inicial)
 */
function calculateHookScore(
  clip: ClipSuggestion,
  segments: TranscriptionSegment[]
): number {
  let score = 0;

  // Presença de hook
  if (clip.hooks.length > 0) {
    score += 30;
  }

  // Tipo de hook
  const hookTypes = clip.hooks.map((h) => h.hookType);
  if (hookTypes.includes("question")) score += 20; // Perguntas são muito eficazes
  if (hookTypes.includes("emotional")) score += 15; // Emoção é engajante
  if (hookTypes.includes("call-to-action")) score += 10; // CTA direto

  // Posição do hook (mais cedo é melhor)
  if (segments.length > 0 && segments[0].isHook) {
    score += 25; // Hook no início é ideal
  }

  return Math.min(100, score);
}

/**
 * Calcula score de fluidez (flow)
 */
function calculateFlowScore(
  segments: TranscriptionSegment[],
  transcription: AdvancedTranscription
): number {
  let score = 50; // Base

  // Analisar mudanças de sentimento (transições suaves)
  const sentimentChanges = transcription.sentimentCurve
    .filter((s) => segments[0]?.startTime <= s.time && s.time <= segments[segments.length - 1]?.endTime)
    .slice(0, -1)
    .map((s, i, arr) => Math.abs(s.sentiment - arr[i + 1].sentiment));

  const avgSentimentChange = sentimentChanges.length > 0
    ? sentimentChanges.reduce((a, b) => a + b, 0) / sentimentChanges.length
    : 0;

  // Mudanças suaves = melhor flow
  if (avgSentimentChange < 0.3) score += 30;
  else if (avgSentimentChange < 0.5) score += 20;
  else if (avgSentimentChange < 0.7) score += 10;

  // Duração ideal (45-60s é ótimo)
  const duration = segments[segments.length - 1]?.endTime - segments[0]?.startTime || 0;
  if (duration >= 45 && duration <= 60) score += 20;
  else if (duration >= 30 && duration <= 90) score += 10;

  return Math.min(100, score);
}

/**
 * Calcula score de valor (informação útil)
 */
function calculateValueScore(segments: TranscriptionSegment[]): number {
  let score = 40; // Base

  // Contar palavras-chave por segmento
  const avgKeywordsPerSegment = segments.reduce(
    (sum, s) => sum + (s.keywords?.length || 0),
    0
  ) / Math.max(1, segments.length);

  if (avgKeywordsPerSegment > 2) score += 30;
  else if (avgKeywordsPerSegment > 1) score += 15;

  // Presença de números/dados
  const hasData = segments.some((s) =>
    /\d+|dados|estatística|pesquisa|estudo/i.test(s.text)
  );
  if (hasData) score += 20;

  // Presença de explicação
  const hasExplanation = segments.some((s) =>
    /porque|como|por que|motivo|razão|explicação/i.test(s.text)
  );
  if (hasExplanation) score += 15;

  return Math.min(100, score);
}

/**
 * Calcula score de tendência
 */
function calculateTrendScore(keywords: string[]): number {
  // Palavras-chave populares em tendências
  const trendingKeywords = [
    "viral", "trending", "novo", "incrível", "espetacular",
    "hack", "dica", "segredo", "revelação", "descoberta",
    "ai", "inteligência artificial", "tecnologia", "inovação",
  ];

  let score = 30; // Base

  keywords.forEach((kw) => {
    if (trendingKeywords.some((tk) => kw.includes(tk))) {
      score += 15;
    }
  });

  return Math.min(100, score);
}

/**
 * Calcula score de retenção
 */
function calculateRetentionScore(
  segments: TranscriptionSegment[],
  transcription: AdvancedTranscription
): number {
  let score = 50; // Base

  // Variação de emoção (mantém espectador interessado)
  const emotions = transcription.emotionCurve
    .filter((e) => segments[0]?.startTime <= e.time && e.time <= segments[segments.length - 1]?.endTime)
    .map((e) => e.emotion);

  const uniqueEmotions = new Set(emotions).size;
  if (uniqueEmotions >= 3) score += 30;
  else if (uniqueEmotions >= 2) score += 15;

  // Presença de surpresa/mudança
  const hasSurprise = segments.some((s) => /surpresa|inesperado|wow|uau/i.test(s.text));
  if (hasSurprise) score += 20;

  return Math.min(100, score);
}

/**
 * Calcula score de engajamento
 */
function calculateEngagementScore(segments: TranscriptionSegment[]): number {
  let score = 40; // Base

  // Perguntas diretas ao espectador
  const questions = segments.filter((s) => /\?$/.test(s.text)).length;
  score += Math.min(30, questions * 10);

  // Imperativas (comandos)
  const imperatives = segments.filter((s) =>
    /^(Veja|Escuta|Olha|Clique|Compartilhe|Inscreva)/i.test(s.text)
  ).length;
  score += Math.min(20, imperatives * 10);

  // Palavras de emoção
  const emotionalWords = segments.filter((s) =>
    /incrível|fantástico|maravilhoso|horrível|terrível/i.test(s.text)
  ).length;
  score += Math.min(20, emotionalWords * 5);

  return Math.min(100, score);
}

/**
 * Calcula score de compartilhabilidade
 */
function calculateShareabilityScore(segments: TranscriptionSegment[]): number {
  let score = 50; // Base

  // Conteúdo inspirador/motivacional
  const isInspirational = segments.some((s) =>
    /inspiração|motivação|sucesso|conquista|objetivo|sonho/i.test(s.text)
  );
  if (isInspirational) score += 20;

  // Conteúdo educativo
  const isEducational = segments.some((s) =>
    /aprenda|dica|tutorial|como|guia|passo a passo/i.test(s.text)
  );
  if (isEducational) score += 20;

  // Conteúdo humorístico
  const isHumorous = segments.some((s) =>
    /haha|rsrs|engraçado|piada|brincadeira|humor/i.test(s.text)
  );
  if (isHumorous) score += 15;

  return Math.min(100, score);
}

/**
 * Calcula score de novidade
 */
function calculateNoveltyScore(segments: TranscriptionSegment[]): number {
  let score = 50; // Base

  // Palavras de novidade
  const noveltyWords = segments.filter((s) =>
    /novo|inédito|primeira vez|descoberta|revelação|exclusivo/i.test(s.text)
  ).length;
  score += Math.min(30, noveltyWords * 10);

  return Math.min(100, score);
}

/**
 * Calcula score emocional
 */
function calculateEmotionalScore(
  segments: TranscriptionSegment[],
  transcription: AdvancedTranscription
): number {
  let score = 40; // Base

  // Picos de emoção
  const emotionalSegments = segments.filter((s) => s.emotion && s.emotion !== undefined);
  score += Math.min(30, emotionalSegments.length * 5);

  // Variação emocional
  const emotions = transcription.emotionCurve
    .filter((e) => segments[0]?.startTime <= e.time && e.time <= segments[segments.length - 1]?.endTime)
    .map((e) => e.emotion);
  const uniqueEmotions = new Set(emotions).size;
  score += Math.min(20, uniqueEmotions * 5);

  return Math.min(100, score);
}

/**
 * Calcula score de call-to-action
 */
function calculateCTAScore(segments: TranscriptionSegment[]): number {
  let score = 30; // Base

  // Presença de CTA
  const hasCTA = segments.some((s) =>
    /clique|compartilhe|inscreva|comente|visite|acesse|compre|baixe|siga/i.test(s.text || "")
  );
  if (hasCTA) score += 40;

  // CTA no final é melhor
  const lastSegment = segments[segments.length - 1];
  if (lastSegment && /clique|compartilhe|inscreva|comente/i.test(lastSegment.text || "")) {
    score += 30;
  }

  return Math.min(100, score);
}

/**
 * Calcula scores por plataforma
 */
function calculatePlatformScores(factors: ViralityFactors): Record<string, number> {
  return {
    tiktok: Math.round(
      factors.hook * 0.2 +
      factors.flow * 0.2 +
      factors.trend * 0.2 +
      factors.engagement * 0.15 +
      factors.emotional * 0.15 +
      factors.retention * 0.1
    ),
    youtube: Math.round(
      factors.value * 0.2 +
      factors.flow * 0.2 +
      factors.hook * 0.15 +
      factors.callToAction * 0.15 +
      factors.engagement * 0.15 +
      factors.shareability * 0.15
    ),
    instagram: Math.round(
      factors.emotional * 0.2 +
      factors.shareability * 0.2 +
      factors.trend * 0.15 +
      factors.engagement * 0.15 +
      factors.hook * 0.15 +
      factors.novelty * 0.15
    ),
    rumble: Math.round(
      factors.value * 0.2 +
      factors.hook * 0.15 +
      factors.flow * 0.15 +
      factors.engagement * 0.15 +
      factors.trend * 0.15 +
      factors.callToAction * 0.2
    ),
  };
}

/**
 * Estima número de views
 */
function estimateViews(viralityScore: number): number {
  // Modelo simples: score maior = mais views
  // Assumindo distribuição logarítmica
  if (viralityScore >= 90) return 500000 + Math.random() * 2500000; // 500K-3M
  if (viralityScore >= 80) return 100000 + Math.random() * 400000; // 100K-500K
  if (viralityScore >= 70) return 50000 + Math.random() * 150000; // 50K-200K
  if (viralityScore >= 60) return 10000 + Math.random() * 90000; // 10K-100K
  return 1000 + Math.random() * 9000; // 1K-10K
}

/**
 * Estima taxa de engajamento
 */
function estimateEngagementRate(viralityScore: number): number {
  // Taxa de engajamento típica: 3-8%
  const baseRate = 0.03 + (viralityScore / 100) * 0.05;
  return Math.min(0.15, baseRate);
}

/**
 * Gera recomendações baseadas nos fatores
 */
function generateRecommendations(
  factors: ViralityFactors,
  segments: TranscriptionSegment[]
): string[] {
  const recommendations: string[] = [];

  if (factors.hook < 70) {
    recommendations.push("Fortaleça o gancho inicial com uma pergunta ou afirmação impactante");
  }

  if (factors.flow < 70) {
    recommendations.push("Melhore a transição entre segmentos para melhor fluidez");
  }

  if (factors.value < 70) {
    recommendations.push("Adicione mais informação útil ou dados ao conteúdo");
  }

  if (factors.trend < 70) {
    recommendations.push("Alinhe o conteúdo com tendências atuais do TikTok/YouTube");
  }

  if (factors.callToAction < 70) {
    recommendations.push("Adicione um call-to-action claro no final do vídeo");
  }

  if (factors.emotional < 70) {
    recommendations.push("Aumente o impacto emocional com tom mais expressivo");
  }

  return recommendations;
}

/**
 * Compara com padrões de vídeos virais
 */
function compareWithPatterns(
  factors: ViralityFactors,
  overall: number
): ViralityScore["comparison"] {
  // Percentil comparado com vídeos virais (simplificado)
  const percentile = Math.round((overall / 100) * 100);

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  // Identificar forças
  if (factors.hook >= 80) strengths.push("Hook muito forte");
  if (factors.emotional >= 80) strengths.push("Impacto emocional alto");
  if (factors.engagement >= 80) strengths.push("Potencial de engajamento excelente");
  if (factors.trend >= 80) strengths.push("Alinhado com tendências");

  // Identificar fraquezas
  if (factors.hook < 60) weaknesses.push("Hook fraco - considere reposicionar");
  if (factors.flow < 60) weaknesses.push("Flow irregular - melhore transições");
  if (factors.value < 60) weaknesses.push("Pouco valor agregado - adicione informação");
  if (factors.callToAction < 60) weaknesses.push("CTA fraco ou ausente");

  return {
    percentile,
    strengths: strengths.length > 0 ? strengths : ["Conteúdo sólido"],
    weaknesses: weaknesses.length > 0 ? weaknesses : ["Sem fraquezas significativas"],
  };
}
