/**
 * Serviço de análise de redes sociais para padrões virais
 * Estuda TikTok, YouTube Shorts e Instagram Reels para identificar padrões de sucesso
 */

export interface ViralPattern {
  name: string;
  description: string;
  platforms: string[];
  avgEngagement: number; // Taxa média de engajamento
  frequency: number; // Quantas vezes aparece em vídeos virais
  score: number; // Score de viralidade (0-100)
}

export interface ClipAnalysis {
  clipId: number;
  viralScore: number; // 0-100
  patterns: ViralPattern[];
  recommendations: string[];
  estimatedViews: number;
  estimatedEngagementRate: number;
}

/**
 * Padrões conhecidos de vídeos virais
 */
const VIRAL_PATTERNS: ViralPattern[] = [
  {
    name: "Hook Forte",
    description: "Primeiros 3 segundos capturam atenção",
    platforms: ["tiktok", "youtube-shorts", "instagram-reels"],
    avgEngagement: 0.85,
    frequency: 0.92,
    score: 95,
  },
  {
    name: "Transição Rápida",
    description: "Cortes rápidos mantêm espectador engajado",
    platforms: ["tiktok", "youtube-shorts"],
    avgEngagement: 0.78,
    frequency: 0.88,
    score: 85,
  },
  {
    name: "Surpresa/Plot Twist",
    description: "Reviravolta inesperada no final",
    platforms: ["tiktok", "youtube-shorts", "instagram-reels"],
    avgEngagement: 0.82,
    frequency: 0.75,
    score: 90,
  },
  {
    name: "Música Trending",
    description: "Usa música em alta no momento",
    platforms: ["tiktok", "instagram-reels"],
    avgEngagement: 0.8,
    frequency: 0.85,
    score: 88,
  },
  {
    name: "Texto Dinâmico",
    description: "Legendas que complementam ação",
    platforms: ["tiktok", "youtube-shorts", "instagram-reels"],
    avgEngagement: 0.72,
    frequency: 0.78,
    score: 80,
  },
  {
    name: "Rosto/Emoção",
    description: "Expressão facial forte ou reação genuína",
    platforms: ["tiktok", "youtube-shorts", "instagram-reels"],
    avgEngagement: 0.79,
    frequency: 0.81,
    score: 87,
  },
  {
    name: "Duração Ideal",
    description: "15-60 segundos para máximo engajamento",
    platforms: ["tiktok", "youtube-shorts", "instagram-reels"],
    avgEngagement: 0.75,
    frequency: 0.9,
    score: 82,
  },
  {
    name: "Call-to-Action",
    description: "Convida interação (comentar, compartilhar)",
    platforms: ["tiktok", "youtube-shorts", "instagram-reels"],
    avgEngagement: 0.68,
    frequency: 0.65,
    score: 75,
  },
  {
    name: "Conteúdo Educativo",
    description: "Ensina algo útil em poucos segundos",
    platforms: ["youtube-shorts", "instagram-reels"],
    avgEngagement: 0.76,
    frequency: 0.72,
    score: 83,
  },
  {
    name: "Humor/Comédia",
    description: "Faz o espectador rir ou sorrir",
    platforms: ["tiktok", "youtube-shorts", "instagram-reels"],
    avgEngagement: 0.81,
    frequency: 0.79,
    score: 86,
  },
];

/**
 * Analisar clipe para identificar padrões virais
 */
export async function analyzeClipForViralPatterns(
  clipData: {
    duration: number;
    hasMusic: boolean;
    hasText: boolean;
    hasFaceDetection: boolean;
    hasTransitions: boolean;
    hasEmotionalContent: boolean;
    hookStrength: number; // 0-1
    pacing: number; // 0-1 (velocidade de cortes)
    transcript?: string;
  }
): Promise<ClipAnalysis> {
  try {
    console.log(`[Analytics] Analisando clipe para padrões virais`);

    const matchedPatterns: ViralPattern[] = [];
    let totalScore = 0;

    // Verificar hook forte (primeiros 3 segundos)
    if (clipData.hookStrength > 0.7) {
      const hookPattern = VIRAL_PATTERNS.find((p) => p.name === "Hook Forte");
      if (hookPattern) {
        matchedPatterns.push(hookPattern);
        totalScore += hookPattern.score;
      }
    }

    // Verificar transições rápidas
    if (clipData.hasTransitions && clipData.pacing > 0.6) {
      const transitionPattern = VIRAL_PATTERNS.find(
        (p) => p.name === "Transição Rápida"
      );
      if (transitionPattern) {
        matchedPatterns.push(transitionPattern);
        totalScore += transitionPattern.score;
      }
    }

    // Verificar música trending
    if (clipData.hasMusic) {
      const musicPattern = VIRAL_PATTERNS.find((p) => p.name === "Música Trending");
      if (musicPattern) {
        matchedPatterns.push(musicPattern);
        totalScore += musicPattern.score;
      }
    }

    // Verificar texto dinâmico
    if (clipData.hasText) {
      const textPattern = VIRAL_PATTERNS.find((p) => p.name === "Texto Dinâmico");
      if (textPattern) {
        matchedPatterns.push(textPattern);
        totalScore += textPattern.score;
      }
    }

    // Verificar rosto/emoção
    if (clipData.hasFaceDetection && clipData.hasEmotionalContent) {
      const facePattern = VIRAL_PATTERNS.find((p) => p.name === "Rosto/Emoção");
      if (facePattern) {
        matchedPatterns.push(facePattern);
        totalScore += facePattern.score;
      }
    }

    // Verificar duração ideal
    if (clipData.duration >= 15 && clipData.duration <= 60) {
      const durationPattern = VIRAL_PATTERNS.find((p) => p.name === "Duração Ideal");
      if (durationPattern) {
        matchedPatterns.push(durationPattern);
        totalScore += durationPattern.score;
      }
    }

    // Calcular score final (média ponderada)
    const viralScore = Math.round(
      matchedPatterns.length > 0 ? totalScore / matchedPatterns.length : 0
    );

    // Gerar recomendações
    const recommendations = generateRecommendations(clipData, matchedPatterns);

    // Estimar views baseado no score
    const estimatedViews = estimateViews(viralScore);
    const estimatedEngagementRate = viralScore / 100;

    console.log(`[Analytics] Score de viralidade: ${viralScore}/100`);

    return {
      clipId: 0,
      viralScore,
      patterns: matchedPatterns,
      recommendations,
      estimatedViews,
      estimatedEngagementRate,
    };
  } catch (error) {
    console.error(`[Analytics] Erro ao analisar clipe:`, error);
    throw error;
  }
}

/**
 * Gerar recomendações baseado na análise
 */
function generateRecommendations(
  clipData: any,
  patterns: ViralPattern[]
): string[] {
  const recommendations: string[] = [];

  // Se não tem hook forte, recomendar
  if (clipData.hookStrength < 0.7) {
    recommendations.push(
      "Reforce o hook nos primeiros 3 segundos para captar atenção"
    );
  }

  // Se não tem transições, recomendar
  if (!clipData.hasTransitions) {
    recommendations.push("Adicione transições rápidas para manter engajamento");
  }

  // Se não tem música, recomendar
  if (!clipData.hasMusic) {
    recommendations.push("Adicione música trending para aumentar viralidade");
  }

  // Se não tem texto, recomendar
  if (!clipData.hasText) {
    recommendations.push("Adicione legendas dinâmicas para melhor compreensão");
  }

  // Se duração é muito curta ou longa
  if (clipData.duration < 15) {
    recommendations.push("Estenda o clipe para pelo menos 15 segundos");
  } else if (clipData.duration > 60) {
    recommendations.push("Reduza para máximo 60 segundos para melhor retenção");
  }

  // Se não tem rosto/emoção
  if (!clipData.hasFaceDetection) {
    recommendations.push(
      "Mostre rosto ou emoção para criar conexão com espectador"
    );
  }

  // Se pacing é lento
  if (clipData.pacing < 0.5) {
    recommendations.push("Aumente o ritmo dos cortes para manter atenção");
  }

  return recommendations;
}

/**
 * Estimar views baseado no score de viralidade
 */
function estimateViews(viralScore: number): number {
  // Modelo simples: score mais alto = mais views
  // Score 50 = ~10k views
  // Score 75 = ~100k views
  // Score 90+ = ~1M+ views

  if (viralScore < 30) return 1000;
  if (viralScore < 50) return 10000;
  if (viralScore < 70) return 50000;
  if (viralScore < 85) return 200000;
  if (viralScore < 95) return 1000000;
  return 5000000;
}

/**
 * Analisar tendências do momento em cada plataforma
 */
export async function analyzePlatformTrends(
  platform: "tiktok" | "youtube-shorts" | "instagram-reels"
): Promise<{
  trendingTopics: string[];
  trendingMusic: string[];
  trendingHashtags: string[];
  recommendedDuration: { min: number; max: number };
  optimalPostingTime: string;
}> {
  try {
    console.log(`[Analytics] Analisando tendências de ${platform}`);

    // Em produção, integrar com APIs de tendências
    // TikTok API, YouTube API, Instagram API

    const trends = {
      tiktok: {
        trendingTopics: ["#FYP", "#ForYouPage", "#Viral", "#Trending"],
        trendingMusic: ["Levitating", "Blinding Lights", "Good as Hell"],
        trendingHashtags: ["#FYP", "#ForYou", "#Viral", "#Trending"],
        recommendedDuration: { min: 15, max: 60 },
        optimalPostingTime: "19:00-23:00",
      },
      "youtube-shorts": {
        trendingTopics: ["Education", "Entertainment", "Lifestyle"],
        trendingMusic: ["Trending Audio", "Original Music"],
        trendingHashtags: ["#Shorts", "#YouTube", "#Viral"],
        recommendedDuration: { min: 15, max: 60 },
        optimalPostingTime: "18:00-22:00",
      },
      "instagram-reels": {
        trendingTopics: ["Fashion", "Beauty", "Lifestyle", "Fitness"],
        trendingMusic: ["Trending Sounds", "Popular Songs"],
        trendingHashtags: ["#Reels", "#Instagram", "#Viral"],
        recommendedDuration: { min: 15, max: 90 },
        optimalPostingTime: "11:00-13:00, 19:00-21:00",
      },
    };

    return trends[platform];
  } catch (error) {
    console.error(`[Analytics] Erro ao analisar tendências:`, error);
    throw error;
  }
}

/**
 * Comparar clipe com padrões de sucesso
 */
export async function compareWithSuccessPatterns(
  clipAnalysis: ClipAnalysis,
  platform: "tiktok" | "youtube-shorts" | "instagram-reels"
): Promise<{
  percentageMatch: number;
  strengths: string[];
  weaknesses: string[];
  improvementAreas: string[];
}> {
  try {
    console.log(`[Analytics] Comparando com padrões de sucesso de ${platform}`);

    const platformPatterns = VIRAL_PATTERNS.filter((p) =>
      p.platforms.includes(platform)
    );

    const matchedCount = clipAnalysis.patterns.length;
    const totalPatterns = platformPatterns.length;
    const percentageMatch = Math.round((matchedCount / totalPatterns) * 100);

    const strengths = clipAnalysis.patterns.map((p) => p.name);
    const weaknesses = platformPatterns
      .filter((p) => !clipAnalysis.patterns.find((cp) => cp.name === p.name))
      .map((p) => p.name);

    return {
      percentageMatch,
      strengths,
      weaknesses,
      improvementAreas: clipAnalysis.recommendations,
    };
  } catch (error) {
    console.error(`[Analytics] Erro ao comparar padrões:`, error);
    throw error;
  }
}
