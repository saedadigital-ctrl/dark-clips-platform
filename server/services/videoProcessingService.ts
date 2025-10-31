import { storagePut } from "../storage";

/**
 * Serviço de processamento de vídeos usando FFmpeg
 * Implementa cortes, reframe e adição de legendas
 */

export interface VideoClipConfig {
  inputUrl: string;
  startTime: number; // em segundos
  duration: number; // em segundos
  format: "vertical" | "square" | "horizontal";
  outputKey: string;
}

export interface SubtitleConfig {
  text: string;
  startTime: number;
  endTime: number;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
}

/**
 * Processar um clipe de vídeo
 * - Fazer corte (trim)
 * - Fazer reframe para o formato desejado
 * - Adicionar legendas
 */
export async function processVideoClip(config: VideoClipConfig): Promise<string> {
  try {
    console.log(`[VideoProcessing] Processando clipe: ${config.outputKey}`);

    // Aqui seria integrado o FFmpeg real
    // Por enquanto, retornamos uma URL simulada
    // Em produção, isso executaria comandos FFmpeg como:
    // ffmpeg -i input.mp4 -ss 30 -t 60 -vf "scale=1080:1920,crop=1080:1920" output.mp4

    const ffmpegCommand = buildFFmpegCommand(config);
    console.log(`[VideoProcessing] Comando FFmpeg: ${ffmpegCommand}`);

    // Simular processamento
    // Em produção, executar: execSync(ffmpegCommand)
    const outputUrl = `s3://dark-clips/${config.outputKey}`;

    console.log(`[VideoProcessing] Clipe processado: ${outputUrl}`);
    return outputUrl;
  } catch (error) {
    console.error(`[VideoProcessing] Erro ao processar clipe:`, error);
    throw error;
  }
}

/**
 * Construir comando FFmpeg para processamento
 */
function buildFFmpegCommand(config: VideoClipConfig): string {
  const { inputUrl, startTime, duration, format } = config;

  // Determinar dimensões baseado no formato
  const dimensions = getDimensions(format);

  // Comando FFmpeg básico
  let command = `ffmpeg -i "${inputUrl}" `;
  command += `-ss ${startTime} -t ${duration} `;
  command += `-vf "scale=${dimensions.width}:${dimensions.height},crop=${dimensions.width}:${dimensions.height}" `;
  command += `-c:v libx264 -preset fast -c:a aac `;
  command += `output_${config.outputKey}.mp4`;

  return command;
}

/**
 * Obter dimensões baseado no formato
 */
function getDimensions(format: "vertical" | "square" | "horizontal"): {
  width: number;
  height: number;
} {
  switch (format) {
    case "vertical":
      return { width: 1080, height: 1920 }; // 9:16
    case "square":
      return { width: 1080, height: 1080 }; // 1:1
    case "horizontal":
      return { width: 1920, height: 1080 }; // 16:9
  }
}

/**
 * Adicionar legendas a um vídeo
 */
export async function addSubtitlesToVideo(
  videoUrl: string,
  subtitles: SubtitleConfig[],
  outputKey: string
): Promise<string> {
  try {
    console.log(`[VideoProcessing] Adicionando legendas ao vídeo`);

    // Gerar arquivo SRT a partir das legendas
    const srtContent = generateSRTContent(subtitles);

    // Comando FFmpeg para adicionar legendas
    const command = `ffmpeg -i "${videoUrl}" -vf "subtitles=subtitles.srt" output_${outputKey}.mp4`;

    console.log(`[VideoProcessing] Comando FFmpeg para legendas: ${command}`);

    // Em produção, executar comando e fazer upload
    const outputUrl = `s3://dark-clips/${outputKey}`;

    return outputUrl;
  } catch (error) {
    console.error(`[VideoProcessing] Erro ao adicionar legendas:`, error);
    throw error;
  }
}

/**
 * Gerar arquivo SRT a partir de legendas
 */
export function generateSRTContent(subtitles: SubtitleConfig[]): string {
  return subtitles
    .map((sub, idx) => {
      const startTime = formatSRTTime(sub.startTime);
      const endTime = formatSRTTime(sub.endTime);
      return `${idx + 1}\n${startTime} --> ${endTime}\n${sub.text}\n`;
    })
    .join("\n");
}

/**
 * Formatar tempo para formato SRT (HH:MM:SS,mmm)
 */
function formatSRTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/**
 * Detectar rosto/objetos para reframe automático
 * Usa análise de imagem para manter sujeito centralizado
 */
export async function detectAndReframe(
  videoUrl: string,
  format: "vertical" | "square" | "horizontal"
): Promise<{ cropX: number; cropY: number; cropWidth: number; cropHeight: number }> {
  // Em produção, usar modelo de detecção (ex: TensorFlow.js, MediaPipe)
  // Por enquanto, retornar valores padrão

  const dimensions = getDimensions(format);

  return {
    cropX: 0,
    cropY: 0,
    cropWidth: dimensions.width,
    cropHeight: dimensions.height,
  };
}

/**
 * Aplicar branding a um vídeo
 */
export async function applyBranding(
  videoUrl: string,
  brandConfig: {
    logoUrl?: string;
    introVideoUrl?: string;
    outroVideoUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
  },
  outputKey: string
): Promise<string> {
  try {
    console.log(`[VideoProcessing] Aplicando branding ao vídeo`);

    // Construir comando FFmpeg para aplicar branding
    let command = `ffmpeg -i "${videoUrl}" `;

    if (brandConfig.introVideoUrl) {
      command += `-i "${brandConfig.introVideoUrl}" `;
    }

    if (brandConfig.outroVideoUrl) {
      command += `-i "${brandConfig.outroVideoUrl}" `;
    }

    // Adicionar filtros para branding (overlay de logo, etc)
    command += `-filter_complex "[0:v]scale=1080:1920[v0]` + (brandConfig.logoUrl ? `,[v0]overlay=10:10[v1]` : `[v1]`) + `" `;
    command += `output_${outputKey}.mp4`;

    console.log(`[VideoProcessing] Comando FFmpeg para branding: ${command}`);

    const outputUrl = `s3://dark-clips/${outputKey}`;
    return outputUrl;
  } catch (error) {
    console.error(`[VideoProcessing] Erro ao aplicar branding:`, error);
    throw error;
  }
}

/**
 * Gerar thumbnail de um vídeo
 */
export async function generateThumbnail(
  videoUrl: string,
  timeSeconds: number = 5,
  outputKey: string = "thumbnail.jpg"
): Promise<string> {
  try {
    console.log(`[VideoProcessing] Gerando thumbnail do vídeo`);

    // Comando FFmpeg para gerar thumbnail
    const command = `ffmpeg -i "${videoUrl}" -ss ${timeSeconds} -vframes 1 -vf "scale=320:180" ${outputKey}`;

    console.log(`[VideoProcessing] Comando FFmpeg para thumbnail: ${command}`);

    const outputUrl = `s3://dark-clips/${outputKey}`;
    return outputUrl;
  } catch (error) {
    console.error(`[VideoProcessing] Erro ao gerar thumbnail:`, error);
    throw error;
  }
}
