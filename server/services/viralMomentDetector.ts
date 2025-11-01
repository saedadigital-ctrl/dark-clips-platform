/**
 * viralMomentDetector.ts
 * 
 * Serviço avançado para detectar momentos virais em vídeos.
 * Implementa múltiplos heurísticos baseados em:
 * - Análise de transcrição (hooks, palavras-chave, sentimento)
 * - Padrões de sucesso em redes sociais
 * - Dados de tendências
 */

export interface ViralMoment {
  startTime: number;
  endTime: number;
  duration: number;
  type: "hook" | "transition" | "emotional_peak" | "value_delivery" | "cta";
  confidence: number; // 0-1
  score: number; // 0-100
  keywords: string[];
  description: string;
  recommendations: string[];
}

export interface TranscriptionSegment {
  start: number;
  end: number;
  text: string;
}

export interface ViralAnalysis {
  moments: ViralMoment[];
  topMoments: ViralMoment[];
  overallScore: number;
  viralityFactors: {
    hookStrength: number;
    pacing: number;
    emotionalImpact: number;
    trendAlignment: number;
    engagementPotential: number;
  };
  recommendations: string[];
}

/**
 * Detecta hooks (ganchos) - primeiros 3-5 segundos que capturam atenção
 */
export function detectHooks(
  segments: TranscriptionSegment[]
): ViralMoment[] {
  const hooks: ViralMoment[] = [];

  // Palavras que indicam hooks fortes
  const hookPatterns = [
    /você não vai acreditar/i,
    /espera aí/i,
    /olha só/i,
    /vem cá/i,
    /escuta/i,
    /presta atenção/i,
    /sério\?/i,
    /de verdade\?/i,
    /você sabe/i,
    /você conhece/i,
    /você já/i,
    /você viu/i,
    /nunca vi/i,
    /incrível/i,
    /impressionante/i,
  ];

  // Analisar primeiros segmentos
  for (let i = 0; i < Math.min(5, segments.length); i++) {
    const segment = segments[i];
    const text = segment.text.toLowerCase();

    let confidence = 0;
    const matchedPatterns: string[] = [];

    // Verificar padrões de hook
    hookPatterns.forEach((pattern) => {
      if (pattern.test(text)) {
        confidence += 0.15;
        matchedPatterns.push(pattern.source);
      }
    });

    // Bônus se está no início (primeiros 5 segundos)
    if (segment.start < 5) {
      confidence += 0.2;
    }

    // Bônus se tem pontuação exclamativa
    if (text.includes("!")) {
      confidence += 0.1;
    }

    if (confidence > 0.3) {
      hooks.push({
        startTime: segment.start,
        endTime: segment.end,
        duration: segment.end - segment.start,
        type: "hook",
        confidence: Math.min(1, confidence),
        score: Math.round(confidence * 100),
        keywords: matchedPatterns,
        description: `Hook detectado: "${segment.text.substring(0, 50)}..."`,
        recommendations: [
          "Hook forte no início - mantenha esse estilo",
          "Considere expandir este gancho para 5-10 segundos",
        ],
      });
    }
  }

  return hooks;
}

/**
 * Detecta transições rápidas e mudanças de ritmo
 */
export function detectTransitions(
  segments: TranscriptionSegment[]
): ViralMoment[] {
  const transitions: ViralMoment[] = [];

  // Palavras que indicam transições
  const transitionKeywords = [
    "mas", "porém", "contudo", "entretanto", "todavia",
    "agora", "depois", "então", "enquanto", "quando",
    "se", "caso", "embora", "apesar",
  ];

  for (let i = 1; i < segments.length; i++) {
    const prevSegment = segments[i - 1];
    const currSegment = segments[i];

    const currText = currSegment.text.toLowerCase();
    const prevText = prevSegment.text.toLowerCase();

    // Detectar mudança de tópico
    let hasTransition = false;
    transitionKeywords.forEach((kw) => {
      if (currText.startsWith(kw)) {
        hasTransition = true;
      }
    });

    // Detectar mudança de comprimento de frase (ritmo)
    const prevLength = prevText.split(" ").length;
    const currLength = currText.split(" ").length;
    const lengthDiff = Math.abs(prevLength - currLength) / Math.max(prevLength, currLength);

    if (hasTransition || lengthDiff > 0.5) {
      transitions.push({
        startTime: currSegment.start,
        endTime: currSegment.end,
        duration: currSegment.end - currSegment.start,
        type: "transition",
        confidence: hasTransition ? 0.8 : 0.6,
        score: hasTransition ? 75 : 60,
        keywords: transitionKeywords.filter((kw) => currText.includes(kw)),
        description: `Transição detectada: mudança de ritmo`,
        recommendations: [
          "Transição bem colocada - mantém engajamento",
          "Considere adicionar efeito visual aqui",
        ],
      });
    }
  }

  return transitions;
}

/**
 * Detecta picos emocionais baseado em palavras-chave
 */
export function detectEmotionalPeaks(
  segments: TranscriptionSegment[]
): ViralMoment[] {
  const emotionalPeaks: ViralMoment[] = [];

  // Palavras que indicam emoção forte
  const emotionalKeywords = {
    excitement: [
      "incrível", "fantástico", "maravilhoso", "espetacular",
      "impressionante", "wow", "uau", "demais", "perfeito",
    ],
    surprise: [
      "inesperado", "surpresa", "não esperava", "nunca vi",
      "jamais", "impossível", "não acredito",
    ],
    urgency: [
      "agora", "rápido", "imediatamente", "não perca",
      "urgente", "limite", "apenas", "último",
    ],
    fear: [
      "cuidado", "perigo", "atenção", "aviso",
      "cuidado", "risco", "perigoso",
    ],
  };

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const text = segment.text.toLowerCase();

    let emotionType = "";
    let confidence = 0;
    const matchedKeywords: string[] = [];

    // Verificar cada tipo de emoção
    Object.entries(emotionalKeywords).forEach(([type, keywords]) => {
      keywords.forEach((kw) => {
        if (text.includes(kw)) {
          confidence += 0.2;
          matchedKeywords.push(kw);
          if (!emotionType) emotionType = type;
        }
      });
    });

    // Bônus por pontuação exclamativa
    if (text.includes("!")) {
      confidence += 0.15;
    }

    // Bônus por maiúsculas
    if (/[A-Z]{3,}/.test(segment.text)) {
      confidence += 0.1;
    }

    if (confidence > 0.4) {
      emotionalPeaks.push({
        startTime: segment.start,
        endTime: segment.end,
        duration: segment.end - segment.start,
        type: "emotional_peak",
        confidence: Math.min(1, confidence),
        score: Math.round(confidence * 100),
        keywords: matchedKeywords,
        description: `Pico emocional (${emotionType}): "${segment.text.substring(0, 50)}..."`,
        recommendations: [
          "Pico emocional detectado - bom para retenção",
          "Considere adicionar efeito visual ou música aqui",
          "Ideal para criar momento memorável",
        ],
      });
    }
  }

  return emotionalPeaks;
}

/**
 * Detecta entrega de valor (educação, dicas, informação)
 */
export function detectValueDelivery(
  segments: TranscriptionSegment[]
): ViralMoment[] {
  const valuePoints: ViralMoment[] = [];

  // Palavras que indicam entrega de valor
  const valueKeywords = [
    "dica", "hack", "truque", "segredo", "técnica",
    "aprenda", "tutorial", "passo a passo", "guia", "como fazer",
    "método", "estratégia", "fórmula", "receita",
    "descoberta", "revelação", "inédito", "novo",
  ];

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const text = segment.text.toLowerCase();

    let matchCount = 0;
    const matched: string[] = [];

    valueKeywords.forEach((kw) => {
      if (text.includes(kw)) {
        matchCount++;
        matched.push(kw);
      }
    });

    // Verificar se tem número (dados)
    if (/\d+/.test(segment.text)) {
      matchCount += 0.5;
    }

    if (matchCount > 0) {
      valuePoints.push({
        startTime: segment.start,
        endTime: segment.end,
        duration: segment.end - segment.start,
        type: "value_delivery",
        confidence: Math.min(1, matchCount * 0.3),
        score: Math.round(Math.min(100, matchCount * 30)),
        keywords: matched,
        description: `Entrega de valor: "${segment.text.substring(0, 50)}..."`,
        recommendations: [
          "Conteúdo com valor agregado - mantém audiência",
          "Ideal para educação e compartilhamento",
          "Considere expandir esta seção",
        ],
      });
    }
  }

  return valuePoints;
}

/**
 * Detecta call-to-action (CTA)
 */
export function detectCTA(
  segments: TranscriptionSegment[]
): ViralMoment[] {
  const ctas: ViralMoment[] = [];

  // Palavras de CTA
  const ctaKeywords = [
    "clique", "compartilhe", "inscreva", "comente", "visite",
    "acesse", "baixe", "compre", "siga", "acompanhe",
    "tag", "mencione", "desafio", "participar",
  ];

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const text = segment.text.toLowerCase();

    let ctaCount = 0;
    const matched: string[] = [];

    ctaKeywords.forEach((kw) => {
      if (text.includes(kw)) {
        ctaCount++;
        matched.push(kw);
      }
    });

    if (ctaCount > 0) {
      // CTA no final é mais eficaz
      const isAtEnd = i > segments.length * 0.8;
      const confidence = isAtEnd ? 0.9 : 0.7;

      ctas.push({
        startTime: segment.start,
        endTime: segment.end,
        duration: segment.end - segment.start,
        type: "cta",
        confidence,
        score: Math.round(confidence * 100),
        keywords: matched,
        description: `Call-to-action: "${segment.text.substring(0, 50)}..."`,
        recommendations: [
          isAtEnd
            ? "CTA no final - posicionamento ideal"
            : "CTA detectado - considere mover para o final",
          "Torne o CTA mais claro e direto",
          "Aumente tom de urgência",
        ],
      });
    }
  }

  return ctas;
}

/**
 * Análise completa de momentos virais
 */
export function analyzeViralMoments(
  segments: TranscriptionSegment[]
): ViralAnalysis {
  // Detectar todos os tipos de momentos
  const hooks = detectHooks(segments);
  const transitions = detectTransitions(segments);
  const emotionalPeaks = detectEmotionalPeaks(segments);
  const valuePoints = detectValueDelivery(segments);
  const ctas = detectCTA(segments);

  // Combinar todos os momentos
  const allMoments = [
    ...hooks,
    ...transitions,
    ...emotionalPeaks,
    ...valuePoints,
    ...ctas,
  ];

  // Ordenar por score
  allMoments.sort((a, b) => b.score - a.score);

  // Top 5 momentos
  const topMoments = allMoments.slice(0, 5);

  // Calcular fatores de viralidade
  const hookStrength = hooks.length > 0
    ? hooks.reduce((sum, h) => sum + h.score, 0) / hooks.length
    : 0;

  const pacing = transitions.length > 0
    ? Math.min(100, (transitions.length / segments.length) * 100)
    : 0;

  const emotionalImpact = emotionalPeaks.length > 0
    ? emotionalPeaks.reduce((sum, e) => sum + e.score, 0) / emotionalPeaks.length
    : 0;

  const trendAlignment = valuePoints.length > 0
    ? Math.min(100, (valuePoints.length / segments.length) * 100)
    : 0;

  const engagementPotential = ctas.length > 0
    ? Math.min(100, (ctas.length / segments.length) * 100 + 30)
    : 0;

  // Score geral (média ponderada)
  const overallScore = Math.round(
    hookStrength * 0.2 +
    pacing * 0.15 +
    emotionalImpact * 0.2 +
    trendAlignment * 0.2 +
    engagementPotential * 0.25
  );

  // Gerar recomendações
  const recommendations: string[] = [];

  if (hookStrength < 60) {
    recommendations.push("Fortaleça o hook inicial para capturar atenção");
  }
  if (pacing < 40) {
    recommendations.push("Aumente a variação de ritmo e transições");
  }
  if (emotionalImpact < 50) {
    recommendations.push("Adicione mais emoção e expressão");
  }
  if (trendAlignment < 50) {
    recommendations.push("Inclua mais palavras-chave em tendência");
  }
  if (engagementPotential < 40) {
    recommendations.push("Adicione call-to-action mais claros");
  }

  return {
    moments: allMoments,
    topMoments,
    overallScore,
    viralityFactors: {
      hookStrength: Math.round(hookStrength),
      pacing: Math.round(pacing),
      emotionalImpact: Math.round(emotionalImpact),
      trendAlignment: Math.round(trendAlignment),
      engagementPotential: Math.round(engagementPotential),
    },
    recommendations,
  };
}
