import { transcribeAudio } from "../_core/voiceTranscription";
import { detectClipMoments, extractSegments } from "./transcriptionService";
import { reframeVideo } from "./reframeService";
import { analyzeClipForViralPatterns } from "./socialAnalyticsService";

/**
 * Serviço de processamento de vídeos via link
 * Processa vídeos diretamente do link sem fazer upload
 */

export interface LinkProcessingConfig {
  url: string;
  platform?: "youtube" | "vimeo" | "google-drive" | "tiktok" | "instagram";
  numberOfClips?: number; // Quantos clipes gerar (padrão: 5)
  clipsFormat?: "vertical" | "square" | "horizontal";
  autoPublish?: boolean;
  targetPlatforms?: Array<"youtube" | "tiktok" | "instagram">;
}

export interface GeneratedClip {
  id: string;
  startTime: number;
  duration: number;
  title: string;
  description: string;
  viralScore: number;
  previewUrl: string;
  format: string;
  patterns: string[];
  recommendations: string[];
}

export interface ProcessingResult {
  videoId: string;
  videoTitle: string;
  videoDuration: number;
  clipsGenerated: GeneratedClip[];
  transcription: string;
  processingTime: number;
  status: "completed" | "processing" | "failed";
}

/**
 * Processar vídeo via link e gerar clipes automaticamente
 */
export async function processVideoFromLink(
  config: LinkProcessingConfig
): Promise<ProcessingResult> {
  const startTime = Date.now();

  try {
    console.log(`[LinkProcessing] Iniciando processamento de ${config.url}`);

    // 1. Validar e obter informações do vídeo
    console.log(`[LinkProcessing] Validando link...`);
    const videoInfo = await getVideoInfoFromLink(config.url);

    // 2. Extrair áudio para transcrição
    console.log(`[LinkProcessing] Extraindo áudio...`);
    const audioUrl = await extractAudioFromLink(config.url);

    // 3. Transcrever áudio
    console.log(`[LinkProcessing] Transcrevendo áudio...`);
    const transcription = await transcribeAudio({
      audioUrl,
      prompt: "Transcrever com precisão, mantendo pontuação",
    });

    if ("error" in transcription) {
      throw new Error(`Transcrição falhou: ${transcription.error}`);
    }

    // 4. Detectar momentos virais na transcrição
    console.log(`[LinkProcessing] Detectando momentos virais...`);
    const segments = extractSegments(transcription.segments || []);
    const viralMoments = detectClipMoments(
      transcription.text || "",
      segments,
      30, // Mínimo 30 segundos
      90 // Máximo 90 segundos
    );

    // 5. Selecionar top N momentos para gerar clipes
    const numberOfClips = config.numberOfClips || 5;
    const selectedMoments = viralMoments.slice(0, numberOfClips);

    // 6. Gerar clipes
    console.log(`[LinkProcessing] Gerando ${selectedMoments.length} clipes...`);
    const clipsFormat = config.clipsFormat || "vertical";
    const generatedClips: GeneratedClip[] = [];

    for (let i = 0; i < selectedMoments.length; i++) {
      const moment = selectedMoments[i];

      // Fazer reframe do clipe
      const reframeResult = await reframeVideo({
        inputVideoUrl: config.url,
        outputFormat: clipsFormat,
        detectFace: true,
        detectObjects: false,
        padding: 50,
      });

      // Analisar viralidade do clipe
      const analysis = await analyzeClipForViralPatterns({
        duration: moment.duration,
        hasMusic: false, // Será adicionado depois
        hasText: false, // Será adicionado depois
        hasFaceDetection: reframeResult.detections.length > 0,
        hasTransitions: false,
        hasEmotionalContent: false,
        hookStrength: moment.score / 10, // Normalizar score
        pacing: 0.7, // Valor padrão
      });

      const clip: GeneratedClip = {
        id: `clip_${i + 1}_${Date.now()}`,
        startTime: moment.start,
        duration: moment.duration,
        title: `Clipe ${i + 1} - ${videoInfo.title}`,
        description: `Melhor momento do vídeo: ${videoInfo.title}`,
        viralScore: analysis.viralScore,
        previewUrl: `https://example.com/preview_${i + 1}.mp4`,
        format: clipsFormat,
        patterns: analysis.patterns.map((p) => p.name),
        recommendations: analysis.recommendations,
      };

      generatedClips.push(clip);
    }

    // 7. Ordenar clipes por viralidade
    generatedClips.sort((a, b) => b.viralScore - a.viralScore);

    const processingTime = Date.now() - startTime;

    console.log(
      `[LinkProcessing] Processamento concluído em ${processingTime}ms`
    );

    return {
      videoId: `video_${Date.now()}`,
      videoTitle: videoInfo.title,
      videoDuration: videoInfo.duration,
      clipsGenerated: generatedClips,
      transcription: transcription.text || "",
      processingTime,
      status: "completed",
    };
  } catch (error) {
    console.error(`[LinkProcessing] Erro ao processar vídeo:`, error);
    throw error;
  }
}

/**
 * Obter informações do vídeo sem fazer download
 */
async function getVideoInfoFromLink(url: string): Promise<{
  title: string;
  duration: number;
  thumbnail: string;
  platform: string;
}> {
  // Em produção, usar yt-dlp -j para obter JSON
  // const command = `yt-dlp -j "${url}"`;
  // const output = execSync(command, { encoding: 'utf-8' });
  // const info = JSON.parse(output);

  // Simulação
  return {
    title: "Vídeo do YouTube",
    duration: 600,
    thumbnail: "https://example.com/thumb.jpg",
    platform: "youtube",
  };
}

/**
 * Extrair áudio do vídeo via link
 */
async function extractAudioFromLink(url: string): Promise<string> {
  // Em produção, usar yt-dlp para extrair áudio
  // const command = `yt-dlp -x --audio-format mp3 "${url}"`;

  // Simulação
  const audioUrl = `https://example.com/audio_${Date.now()}.mp3`;
  console.log(`[LinkProcessing] Áudio extraído: ${audioUrl}`);

  return audioUrl;
}

/**
 * Gerar título automático para clipe baseado no conteúdo
 */
export function generateClipTitle(
  originalTitle: string,
  clipIndex: number,
  viralScore: number
): string {
  const prefixes = [
    "🔥 Momento viral",
    "⚡ Destaque",
    "💥 Imperdível",
    "🎯 Melhor parte",
    "✨ Essencial",
  ];

  const prefix = prefixes[clipIndex % prefixes.length];
  const scoreLabel =
    viralScore > 85 ? "Muito viral" : viralScore > 70 ? "Viral" : "Bom";

  return `${prefix} - ${scoreLabel} | ${originalTitle}`;
}

/**
 * Gerar descrição automática para clipe
 */
export function generateClipDescription(
  originalDescription: string,
  viralScore: number,
  patterns: string[]
): string {
  const baseDescription = originalDescription || "Confira este clipe incrível!";
  const scoreEmoji = viralScore > 85 ? "🔥" : viralScore > 70 ? "⚡" : "👍";

  const hashtags = patterns
    .slice(0, 3)
    .map((p) => `#${p.replace(/\s+/g, "")}`)
    .join(" ");

  return `${scoreEmoji} ${baseDescription}\n\n${hashtags}\n\n#Shorts #Viral #Trending`;
}

/**
 * Validar se URL é de vídeo suportado
 */
export function isValidVideoUrl(url: string): boolean {
  const supportedPlatforms = [
    "youtube.com",
    "youtu.be",
    "vimeo.com",
    "drive.google.com",
    "tiktok.com",
    "instagram.com",
  ];

  return supportedPlatforms.some((platform) => url.includes(platform));
}

/**
 * Estimar tempo de processamento baseado na duração do vídeo
 */
export function estimateProcessingTime(videoDuration: number): number {
  // Estimativa: ~1 segundo de processamento por 10 segundos de vídeo
  // Mais overhead para transcrição (~30 segundos)
  return Math.ceil(videoDuration / 10) + 30;
}

/**
 * Limpar arquivos temporários após processamento
 */
export async function cleanupTemporaryFiles(videoId: string): Promise<void> {
  try {
    console.log(`[LinkProcessing] Limpando arquivos temporários de ${videoId}`);
    // Em produção, deletar arquivos do S3 ou sistema de arquivos
    // await deleteFile(`temp/${videoId}.mp4`);
    // await deleteFile(`temp/${videoId}.mp3`);
  } catch (error) {
    console.error(`[LinkProcessing] Erro ao limpar arquivos:`, error);
  }
}
