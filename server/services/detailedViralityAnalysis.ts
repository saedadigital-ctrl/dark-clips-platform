/**
 * Serviço de análise detalhada de viralidade
 * Fornece breakdown completo dos fatores que contribuem para o score
 */

export interface ViralityFactor {
  name: string;
  score: number; // 0-100
  weight: number; // 0-1 (peso relativo)
  contribution: number; // contribuição final para o score
  description: string;
  status: "excellent" | "good" | "fair" | "poor";
  recommendation?: string;
}

export interface DetailedViralityAnalysis {
  clipId: string;
  overallScore: number; // 0-100
  confidence: number; // 0-1 (confiança da análise)
  factors: ViralityFactor[];
  platformComparison: {
    platform: string;
    percentageMatch: number;
    strengths: string[];
    weaknesses: string[];
  }[];
  topRecommendations: string[];
  estimatedViews: number;
  estimatedEngagementRate: number;
  viralityTier: "viral" | "trending" | "good" | "fair" | "poor";
}

/**
 * Fatores de viralidade com pesos padrão
 */
const VIRALITY_FACTORS = [
  {
    name: "Hook Strength",
    weight: 0.15,
    description: "Força do gancho nos primeiros 3 segundos",
    maxScore: 100,
  },
  {
    name: "Pacing & Transitions",
    weight: 0.12,
    description: "Velocidade de cortes e transições",
    maxScore: 100,
  },
  {
    name: "Visual Appeal",
    weight: 0.10,
    description: "Qualidade visual e composição",
    maxScore: 100,
  },
  {
    name: "Audio Quality",
    weight: 0.08,
    description: "Qualidade do áudio e música",
    maxScore: 100,
  },
  {
    name: "Emotional Impact",
    weight: 0.12,
    description: "Impacto emocional (riso, surpresa, inspiração)",
    maxScore: 100,
  },
  {
    name: "Story Arc",
    weight: 0.10,
    description: "Estrutura narrativa e resolução",
    maxScore: 100,
  },
  {
    name: "Text & Captions",
    weight: 0.08,
    description: "Qualidade de legendas e textos",
    maxScore: 100,
  },
  {
    name: "Trending Elements",
    weight: 0.10,
    description: "Uso de sons, hashtags e trends atuais",
    maxScore: 100,
  },
  {
    name: "Audience Relevance",
    weight: 0.08,
    description: "Relevância para o público-alvo",
    maxScore: 100,
  },
  {
    name: "Call-to-Action",
    weight: 0.07,
    description: "Clareza e efetividade do CTA",
    maxScore: 100,
  },
];

/**
 * Analisar clipe com breakdown detalhado de fatores
 */
export async function analyzeClipDetailed(clipData: {
  duration: number;
  hasMusic: boolean;
  hasText: boolean;
  hasFaceDetection: boolean;
  hasTransitions: boolean;
  hasEmotionalContent: boolean;
  hookStrength: number; // 0-1
  pacing: number; // 0-1
  visualQuality: number; // 0-1
  audioQuality: number; // 0-1
  storyArc: number; // 0-1
  trendingScore: number; // 0-1
  audienceRelevance: number; // 0-1
  callToActionStrength: number; // 0-1
}): Promise<DetailedViralityAnalysis> {
  const factors: ViralityFactor[] = [];

  // 1. Hook Strength
  const hookScore = clipData.hookStrength * 100;
  factors.push({
    name: "Hook Strength",
    score: Math.round(hookScore),
    weight: 0.15,
    contribution: 0,
    description: "Força do gancho nos primeiros 3 segundos",
    status: getStatus(hookScore),
    recommendation:
      hookScore < 70
        ? "Reforce o hook nos primeiros 3 segundos com ação ou pergunta impactante"
        : undefined,
  });

  // 2. Pacing & Transitions
  const pacingScore = clipData.pacing * 100;
  factors.push({
    name: "Pacing & Transitions",
    score: Math.round(pacingScore),
    weight: 0.12,
    contribution: 0,
    description: "Velocidade de cortes e transições",
    status: getStatus(pacingScore),
    recommendation:
      pacingScore < 70
        ? "Aumente o ritmo com cortes mais rápidos e transições dinâmicas"
        : undefined,
  });

  // 3. Visual Appeal
  const visualScore = clipData.visualQuality * 100;
  factors.push({
    name: "Visual Appeal",
    score: Math.round(visualScore),
    weight: 0.10,
    contribution: 0,
    description: "Qualidade visual e composição",
    status: getStatus(visualScore),
    recommendation:
      visualScore < 70 ? "Melhore a iluminação e composição visual" : undefined,
  });

  // 4. Audio Quality
  const audioScore = clipData.audioQuality * 100;
  factors.push({
    name: "Audio Quality",
    score: Math.round(audioScore),
    weight: 0.08,
    contribution: 0,
    description: "Qualidade do áudio e música",
    status: getStatus(audioScore),
    recommendation:
      audioScore < 70
        ? "Use áudio de alta qualidade e música trending"
        : undefined,
  });

  // 5. Emotional Impact
  const emotionalScore = clipData.hasEmotionalContent ? 85 : 50;
  factors.push({
    name: "Emotional Impact",
    score: emotionalScore,
    weight: 0.12,
    contribution: 0,
    description: "Impacto emocional (riso, surpresa, inspiração)",
    status: getStatus(emotionalScore),
    recommendation:
      emotionalScore < 70
        ? "Adicione momentos de surpresa ou emoção genuína"
        : undefined,
  });

  // 6. Story Arc
  const storyScore = clipData.storyArc * 100;
  factors.push({
    name: "Story Arc",
    score: Math.round(storyScore),
    weight: 0.10,
    contribution: 0,
    description: "Estrutura narrativa e resolução",
    status: getStatus(storyScore),
    recommendation:
      storyScore < 70
        ? "Crie uma estrutura clara: setup → conflito → resolução"
        : undefined,
  });

  // 7. Text & Captions
  const textScore = clipData.hasText ? 80 : 40;
  factors.push({
    name: "Text & Captions",
    score: textScore,
    weight: 0.08,
    contribution: 0,
    description: "Qualidade de legendas e textos",
    status: getStatus(textScore),
    recommendation:
      textScore < 70
        ? "Adicione legendas dinâmicas e bem posicionadas"
        : undefined,
  });

  // 8. Trending Elements
  const trendingScore = clipData.trendingScore * 100;
  factors.push({
    name: "Trending Elements",
    score: Math.round(trendingScore),
    weight: 0.10,
    contribution: 0,
    description: "Uso de sons, hashtags e trends atuais",
    status: getStatus(trendingScore),
    recommendation:
      trendingScore < 70
        ? "Use sons e trends que estão em alta no momento"
        : undefined,
  });

  // 9. Audience Relevance
  const audienceScore = clipData.audienceRelevance * 100;
  factors.push({
    name: "Audience Relevance",
    score: Math.round(audienceScore),
    weight: 0.08,
    contribution: 0,
    description: "Relevância para o público-alvo",
    status: getStatus(audienceScore),
    recommendation:
      audienceScore < 70
        ? "Alinhe o conteúdo melhor com os interesses do seu público"
        : undefined,
  });

  // 10. Call-to-Action
  const ctaScore = clipData.callToActionStrength * 100;
  factors.push({
    name: "Call-to-Action",
    score: Math.round(ctaScore),
    weight: 0.07,
    contribution: 0,
    description: "Clareza e efetividade do CTA",
    status: getStatus(ctaScore),
    recommendation:
      ctaScore < 70
        ? "Adicione um CTA claro (comentar, compartilhar, inscrever)"
        : undefined,
  });

  // Calcular contribuição de cada fator
  let totalScore = 0;
  factors.forEach((factor) => {
    factor.contribution = (factor.score * factor.weight) / 100;
    totalScore += factor.contribution;
  });

  const overallScore = Math.round(totalScore);
  const confidence = 0.85; // Confiança da análise

  // Comparação com plataformas
  const platformComparison = [
    {
      platform: "TikTok",
      percentageMatch: calculatePlatformMatch(factors, "tiktok"),
      strengths: factors
        .filter((f) => f.score > 75)
        .map((f) => f.name),
      weaknesses: factors
        .filter((f) => f.score < 60)
        .map((f) => f.name),
    },
    {
      platform: "YouTube Shorts",
      percentageMatch: calculatePlatformMatch(factors, "youtube-shorts"),
      strengths: factors
        .filter((f) => f.score > 75)
        .map((f) => f.name),
      weaknesses: factors
        .filter((f) => f.score < 60)
        .map((f) => f.name),
    },
    {
      platform: "Instagram Reels",
      percentageMatch: calculatePlatformMatch(factors, "instagram-reels"),
      strengths: factors
        .filter((f) => f.score > 75)
        .map((f) => f.name),
      weaknesses: factors
        .filter((f) => f.score < 60)
        .map((f) => f.name),
    },
  ];

  // Top recomendações
  const topRecommendations = factors
    .filter((f) => f.recommendation)
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map((f) => f.recommendation!);

  // Estimar views
  const estimatedViews = estimateViewsFromScore(overallScore);
  const estimatedEngagementRate = overallScore / 100;

  // Determinar tier de viralidade
  const viralityTier = getViralityTier(overallScore);

  return {
    clipId: `clip_${Date.now()}`,
    overallScore,
    confidence,
    factors,
    platformComparison,
    topRecommendations,
    estimatedViews,
    estimatedEngagementRate,
    viralityTier,
  };
}

/**
 * Determinar status baseado no score
 */
function getStatus(
  score: number
): "excellent" | "good" | "fair" | "poor" {
  if (score >= 85) return "excellent";
  if (score >= 70) return "good";
  if (score >= 55) return "fair";
  return "poor";
}

/**
 * Calcular match com padrões de plataforma
 */
function calculatePlatformMatch(
  factors: ViralityFactor[],
  platform: string
): number {
  // Pesos diferentes para cada plataforma
  const platformWeights: Record<string, Record<string, number>> = {
    tiktok: {
      "Hook Strength": 1.2,
      "Pacing & Transitions": 1.3,
      "Emotional Impact": 1.1,
      "Trending Elements": 1.2,
    },
    "youtube-shorts": {
      "Story Arc": 1.2,
      "Visual Appeal": 1.1,
      "Audio Quality": 1.1,
      "Audience Relevance": 1.2,
    },
    "instagram-reels": {
      "Visual Appeal": 1.3,
      "Emotional Impact": 1.2,
      "Text & Captions": 1.1,
      "Trending Elements": 1.1,
    },
  };

  const weights = platformWeights[platform] || {};
  let totalScore = 0;
  let totalWeight = 0;

  factors.forEach((factor) => {
    const weight = weights[factor.name] || 1;
    totalScore += factor.score * weight;
    totalWeight += 100 * weight;
  });

  return Math.round((totalScore / totalWeight) * 100);
}

/**
 * Estimar views baseado no score
 */
function estimateViewsFromScore(score: number): number {
  if (score < 30) return 1000;
  if (score < 50) return 10000;
  if (score < 70) return 50000;
  if (score < 85) return 200000;
  if (score < 95) return 1000000;
  return 5000000;
}

/**
 * Determinar tier de viralidade
 */
function getViralityTier(
  score: number
): "viral" | "trending" | "good" | "fair" | "poor" {
  if (score >= 85) return "viral";
  if (score >= 70) return "trending";
  if (score >= 55) return "good";
  if (score >= 40) return "fair";
  return "poor";
}

/**
 * Comparar múltiplos clipes
 */
export function compareClips(
  analyses: DetailedViralityAnalysis[]
): {
  bestClip: DetailedViralityAnalysis;
  averageScore: number;
  scoreRange: { min: number; max: number };
  factorComparison: Record<string, number[]>;
} {
  const bestClip = analyses.reduce((prev, current) =>
    current.overallScore > prev.overallScore ? current : prev
  );

  const averageScore =
    analyses.reduce((sum, a) => sum + a.overallScore, 0) / analyses.length;

  const scoreRange = {
    min: Math.min(...analyses.map((a) => a.overallScore)),
    max: Math.max(...analyses.map((a) => a.overallScore)),
  };

  const factorComparison: Record<string, number[]> = {};
  analyses[0].factors.forEach((factor) => {
    factorComparison[factor.name] = analyses.map(
      (a) => a.factors.find((f) => f.name === factor.name)?.score || 0
    );
  });

  return {
    bestClip,
    averageScore,
    scoreRange,
    factorComparison,
  };
}
