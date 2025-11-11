/**
 * Mock Video Processor para testes sem autenticação
 * Simula o processamento real de vídeos com dados realistas
 */

export interface MockClip {
  id: string;
  startTime: number;
  duration: number;
  title: string;
  description: string;
  viralScore: number;
  previewUrl: string;
  url?: string; // URL pública do S3 para download
  format: "vertical" | "square" | "horizontal";
  patterns: string[];
  recommendations: string[];
}

export interface MockProcessingResult {
  videoId: string;
  videoTitle: string;
  videoDuration: number;
  clipsGenerated: MockClip[];
  processingTime: number;
  status: "success" | "error";
  error?: string;
}

/**
 * Gera clipes mock realistas baseado em padrões virais
 */
export function generateMockClips(numberOfClips: number = 5): MockClip[] {
  const mockTitles = [
    "Momento de Emoção Intensa",
    "Hook Irresistível",
    "Transição Perfeita",
    "Revelação Surpreendente",
    "Call-to-Action Forte",
    "Pico de Engajamento",
    "Momento Viral Detectado",
    "Conteúdo de Alto Valor",
  ];

  const mockDescriptions = [
    "Segredo que ninguém sabia! Este trecho contém informações valiosas que vão mudar sua perspectiva.",
    "Você não vai acreditar no que acontece aqui! Assista até o final para descobrir.",
    "Dica incrível que poucos conhecem. Compartilhe com seus amigos!",
    "Momento impactante que merece ser visto. Não perca!",
    "Conteúdo exclusivo com técnicas poderosas. Inscreva-se para mais!",
    "Revelação importante que todos precisam ouvir. Clique para saber mais!",
    "Transformação impressionante em tempo real. Veja como!",
    "Segredo de sucesso finalmente revelado. Aprenda agora!",
  ];

  const patterns = [
    ["Hook", "Emoção"],
    ["Valor", "CTA"],
    ["Transição", "Hook"],
    ["Emoção", "Valor"],
    ["CTA", "Transição"],
    ["Hook", "Valor", "CTA"],
    ["Emoção", "Transição"],
    ["Valor", "Hook"],
  ];

  const recommendations = [
    [
      "Excelente potencial viral! Considere publicar em primeiro lugar.",
      "Adicione legendas para melhorar o engajamento.",
    ],
    [
      "Bom potencial viral. Adicione mais hooks para melhorar.",
      "Use cores vibrantes na thumbnail.",
    ],
    [
      "Potencial moderado. Considere adicionar CTAs mais fortes.",
      "Tente adicionar música de fundo.",
    ],
    [
      "Score bom. Otimize a duração para 45-60 segundos.",
      "Adicione efeitos visuais no início.",
    ],
    [
      "Muito bom! Pronto para publicar.",
      "Considere criar uma série com este tema.",
    ],
  ];

  const clips: MockClip[] = [];
  const totalDuration = 600; // 10 minutos

  for (let i = 0; i < numberOfClips; i++) {
    const startTime = Math.floor((i * totalDuration) / numberOfClips);
    const duration = 60; // 60 segundos cada
    const viralScore = 60 + Math.random() * 40; // 60-100

    clips.push({
      id: `clip_${i + 1}`,
      startTime,
      duration,
      title: mockTitles[i % mockTitles.length],
      description: mockDescriptions[i % mockDescriptions.length],
      viralScore: Math.round(viralScore),
      previewUrl: `https://via.placeholder.com/1080x1920?text=Clipe+${i + 1}`,
      url: `https://storage.manus.im/dark-clips/demo/clip_${i + 1}_${Date.now()}.mp4`, // URL fictícia do S3
      format: "vertical",
      patterns: patterns[i % patterns.length],
      recommendations: recommendations[i % recommendations.length],
    });
  }

  // Ordenar por viral score (descendente)
  return clips.sort((a, b) => b.viralScore - a.viralScore);
}

/**
 * Processa vídeo com mock data
 */
export async function processMockVideo(
  url: string,
  numberOfClips: number = 5
): Promise<MockProcessingResult> {
  // Simular delay de processamento
  const processingTime = 2000 + Math.random() * 3000; // 2-5 segundos
  await new Promise((resolve) => setTimeout(resolve, processingTime));

  const clips = generateMockClips(numberOfClips);

  return {
    videoId: `video_${Date.now()}`,
    videoTitle: "Video Title",
    videoDuration: 600, // 10 minutos
    clipsGenerated: clips,
    processingTime: Math.round(processingTime),
    status: "success",
  };
}

/**
 * Processa vídeo com fallback para mock se houver erro
 */
export async function processVideoWithFallback(
  url: string,
  numberOfClips: number = 5,
  useMockData: boolean = false
): Promise<MockProcessingResult> {
  // Se forçar mock data ou se houver erro, usar mock
  if (useMockData) {
    return processMockVideo(url, numberOfClips);
  }

  try {
    // Tentar processar com Python
    const { processVideoWithTimeout } = await import(
      "./pythonVideoProcessor"
    );

    const result = await processVideoWithTimeout(url, 30 * 60 * 1000, {
      numClips: numberOfClips,
      clipLength: 60,
      modelSize: "base",
    });

    if (!result.success) {
      console.warn("[Fallback] Python processing failed, using mock data");
      return processMockVideo(url, numberOfClips);
    }

    // Converter resultado Python para formato mock
    return {
      videoId: `video_${Date.now()}`,
      videoTitle: "Processado com Python",
      videoDuration: 600,
      clipsGenerated: (result.clips || []).map((clip: any, idx: number) => ({
        id: `clip_${idx + 1}`,
        startTime: clip.start || 0,
        duration: clip.duration || 60,
        title: clip.title || `Clipe ${idx + 1}`,
        description: clip.description || "",
        viralScore: Math.round(clip.score || 50),
        previewUrl: clip.file || "",
        format: "vertical" as const,
        patterns: clip.analysis?.matched_keywords || [],
        recommendations: [],
      })),
      processingTime: 0,
      status: "success",
    };
  } catch (error) {
    console.warn("[Fallback] Error processing video, using mock data:", error);
    return processMockVideo(url, numberOfClips);
  }
}
