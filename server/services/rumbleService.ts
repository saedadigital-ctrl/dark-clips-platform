/**
 * Serviço de integração com Rumble
 * Suporta download, análise e publicação de vídeos
 */

export interface RumbleVideoMetadata {
  id: string;
  title: string;
  description: string;
  duration: number; // em segundos
  author: string;
  views: number;
  uploadDate: Date;
  thumbnail: string;
  url: string;
}

export interface RumbleViralityAnalysis {
  score: number; // 0-100
  factors: {
    politicalRelevance: number; // Rumble é popular para conteúdo político
    controversyLevel: number; // Rumble favorece conteúdo controverso
    communityEngagement: number;
    authorityScore: number; // Credibilidade do autor
    shareability: number; // Potencial de compartilhamento
  };
  estimatedViews: number;
  recommendations: string[];
}

/**
 * Detectar se URL é do Rumble
 */
export function isRumbleUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return (
      urlObj.hostname.includes("rumble.com") ||
      urlObj.hostname.includes("rumble.video")
    );
  } catch {
    return false;
  }
}

/**
 * Extrair ID do vídeo do Rumble
 */
export function extractRumbleVideoId(url: string): string | null {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;

    // Padrões comuns de URL do Rumble:
    // https://rumble.com/v123abc-video-title.html
    // https://rumble.com/embed/v123abc/
    const match = pathname.match(/v([a-z0-9]+)/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Buscar metadados do vídeo do Rumble
 */
export async function fetchRumbleVideoMetadata(
  url: string
): Promise<RumbleVideoMetadata | null> {
  const videoId = extractRumbleVideoId(url);
  if (!videoId) return null;

  try {
    // Mock data - em produção, usar API do Rumble ou web scraping
    return {
      id: videoId,
      title: "Exemplo de Vídeo do Rumble",
      description: "Este é um exemplo de vídeo hospedado no Rumble",
      duration: 480, // 8 minutos
      author: "Criador de Conteúdo",
      views: 15000,
      uploadDate: new Date(),
      thumbnail: `https://rumble.com/api/Media/GetThumbnail?mediaId=${videoId}`,
      url: url,
    };
  } catch (error) {
    console.error("Erro ao buscar metadados do Rumble:", error);
    return null;
  }
}

/**
 * Analisar viralidade específica para Rumble
 * Rumble tem padrões diferentes de YouTube/TikTok
 */
export async function analyzeRumbleVirality(
  clipData: {
    duration: number;
    hasControversialContent: boolean;
    hasNewsValue: boolean;
    authorCredibility: number; // 0-1
    communityEngagement: number; // 0-1
    shareability: number; // 0-1
  }
): Promise<RumbleViralityAnalysis> {
  // Rumble favorece:
  // 1. Conteúdo controverso/polêmico
  // 2. Notícias e análise política
  // 3. Comunidade engajada
  // 4. Autores com credibilidade

  const politicalRelevance = clipData.hasNewsValue ? 85 : 40;
  const controversyLevel = clipData.hasControversialContent ? 80 : 30;
  const communityEngagement = Math.round(clipData.communityEngagement * 100);
  const authorityScore = Math.round(clipData.authorCredibility * 100);
  const shareability = Math.round(clipData.shareability * 100);

  // Calcular score ponderado (diferente de outras plataformas)
  const score = Math.round(
    politicalRelevance * 0.25 +
      controversyLevel * 0.2 +
      communityEngagement * 0.2 +
      authorityScore * 0.2 +
      shareability * 0.15
  );

  // Estimar views baseado em padrões do Rumble
  let estimatedViews = 5000;
  if (score > 80) estimatedViews = 500000;
  else if (score > 70) estimatedViews = 200000;
  else if (score > 60) estimatedViews = 100000;
  else if (score > 50) estimatedViews = 50000;

  // Recomendações específicas para Rumble
  const recommendations: string[] = [];

  if (politicalRelevance < 70) {
    recommendations.push(
      "Adicione contexto político ou de atualidades ao conteúdo"
    );
  }
  if (authorityScore < 70) {
    recommendations.push(
      "Estabeleça credibilidade citando fontes confiáveis"
    );
  }
  if (communityEngagement < 70) {
    recommendations.push(
      "Incentive comentários e discussão na comunidade"
    );
  }
  if (shareability < 70) {
    recommendations.push(
      "Crie conteúdo que as pessoas queiram compartilhar"
    );
  }

  return {
    score,
    factors: {
      politicalRelevance,
      controversyLevel,
      communityEngagement,
      authorityScore,
      shareability,
    },
    estimatedViews,
    recommendations,
  };
}

/**
 * Preparar clipe para publicação no Rumble
 */
export function prepareForRumblePublish(clipData: {
  title: string;
  description: string;
  tags: string[];
  category: string;
  isExplicit: boolean;
}): {
  title: string;
  description: string;
  tags: string[];
  category: string;
  isExplicit: boolean;
  format: "vertical" | "horizontal";
} {
  // Rumble aceita vídeos em qualquer formato
  // Mas recomenda horizontal para melhor visualização
  return {
    ...clipData,
    format: "horizontal",
  };
}

/**
 * Comparar performance esperada em diferentes plataformas
 */
export function compareRumbleWithOthers(
  rumbleAnalysis: RumbleViralityAnalysis,
  otherPlatformScores: {
    tiktok: number;
    youtube: number;
    instagram: number;
  }
): {
  platform: string;
  score: number;
  advantage: string;
  recommendation: string;
}[] {
  return [
    {
      platform: "Rumble",
      score: rumbleAnalysis.score,
      advantage:
        rumbleAnalysis.score > otherPlatformScores.tiktok
          ? "Melhor para conteúdo controverso/político"
          : "Menor potencial que TikTok",
      recommendation:
        rumbleAnalysis.score > 70
          ? "Publique no Rumble como prioridade"
          : "Considere otimizar para TikTok primeiro",
    },
    {
      platform: "TikTok",
      score: otherPlatformScores.tiktok,
      advantage:
        otherPlatformScores.tiktok > rumbleAnalysis.score
          ? "Maior alcance geral"
          : "Menor alcance para este tipo de conteúdo",
      recommendation:
        otherPlatformScores.tiktok > 70
          ? "Publique no TikTok para máximo alcance"
          : "Foque em Rumble para este conteúdo",
    },
    {
      platform: "YouTube Shorts",
      score: otherPlatformScores.youtube,
      advantage: "Bom para conteúdo educacional",
      recommendation:
        otherPlatformScores.youtube > 70
          ? "Publique no YouTube Shorts também"
          : "Considere adicionar contexto educacional",
    },
    {
      platform: "Instagram Reels",
      score: otherPlatformScores.instagram,
      advantage: "Melhor para conteúdo visual",
      recommendation:
        otherPlatformScores.instagram > 70
          ? "Publique no Instagram Reels"
          : "Melhore qualidade visual",
    },
  ];
}

/**
 * Exemplo de fluxo completo com Rumble
 */
export async function processRumbleVideoExample(
  rumbleUrl: string
): Promise<{
  metadata: RumbleVideoMetadata | null;
  analysis: RumbleViralityAnalysis;
  platformComparison: ReturnType<typeof compareRumbleWithOthers>;
  nextSteps: string[];
}> {
  // 1. Buscar metadados
  const metadata = await fetchRumbleVideoMetadata(rumbleUrl);
  if (!metadata) {
    throw new Error("Não foi possível buscar metadados do Rumble");
  }

  // 2. Analisar viralidade
  const analysis = await analyzeRumbleVirality({
    duration: metadata.duration,
    hasControversialContent: true, // Exemplo
    hasNewsValue: true, // Exemplo
    authorCredibility: 0.8, // Exemplo
    communityEngagement: 0.75, // Exemplo
    shareability: 0.85, // Exemplo
  });

  // 3. Comparar com outras plataformas
  const platformComparison = compareRumbleWithOthers(analysis, {
    tiktok: 72,
    youtube: 68,
    instagram: 65,
  });

  // 4. Próximos passos
  const nextSteps = [
    "Baixar vídeo do Rumble",
    "Gerar clipes em formato retrato",
    "Aplicar análise de viralidade",
    "Publicar em plataformas selecionadas",
    "Monitorar performance",
  ];

  return {
    metadata,
    analysis,
    platformComparison,
    nextSteps,
  };
}
