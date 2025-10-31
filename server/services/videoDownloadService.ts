import { storagePut } from "../storage";

/**
 * Serviço de download de vídeos do YouTube e outros sites
 * Usa yt-dlp para extrair vídeos de múltiplas plataformas
 */

export interface VideoDownloadConfig {
  url: string;
  platform?: "youtube" | "vimeo" | "google-drive" | "tiktok" | "instagram";
  quality?: "best" | "high" | "medium" | "low";
}

export interface VideoDownloadResult {
  videoId: string;
  title: string;
  duration: number;
  s3Key: string;
  s3Url: string;
  thumbnail: string;
  platform: string;
}

/**
 * Detectar plataforma a partir da URL
 */
export function detectPlatform(url: string): string {
  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    return "youtube";
  } else if (url.includes("vimeo.com")) {
    return "vimeo";
  } else if (url.includes("drive.google.com")) {
    return "google-drive";
  } else if (url.includes("tiktok.com")) {
    return "tiktok";
  } else if (url.includes("instagram.com")) {
    return "instagram";
  }
  return "unknown";
}

/**
 * Baixar vídeo do YouTube ou outro site
 * Em produção, usar: yt-dlp -f "best[ext=mp4]" -o "%(title)s.%(ext)s" <url>
 */
export async function downloadVideo(
  config: VideoDownloadConfig
): Promise<VideoDownloadResult> {
  try {
    const platform = config.platform || detectPlatform(config.url);
    console.log(`[Download] Iniciando download de ${platform}: ${config.url}`);

    // Em produção, executar yt-dlp
    // const command = `yt-dlp -f "best[ext=mp4]" -j "${config.url}"`;
    // const output = execSync(command, { encoding: 'utf-8' });
    // const info = JSON.parse(output);

    // Simulação para desenvolvimento
    const videoId = `${platform}_${Date.now()}`;
    const title = `Vídeo de ${platform}`;
    const duration = 600; // 10 minutos
    const s3Key = `downloads/${platform}/${videoId}.mp4`;
    const s3Url = `https://s3.amazonaws.com/dark-clips/${s3Key}`;
    const thumbnail = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

    console.log(`[Download] Vídeo baixado: ${title}`);

    return {
      videoId,
      title,
      duration,
      s3Key,
      s3Url,
      thumbnail,
      platform,
    };
  } catch (error) {
    console.error(`[Download] Erro ao baixar vídeo:`, error);
    throw error;
  }
}

/**
 * Validar URL de vídeo
 */
export function validateVideoUrl(url: string): {
  valid: boolean;
  error?: string;
} {
  try {
    new URL(url);

    const platform = detectPlatform(url);
    if (platform === "unknown") {
      return {
        valid: false,
        error: "Plataforma não suportada",
      };
    }

    return { valid: true };
  } catch {
    return {
      valid: false,
      error: "URL inválida",
    };
  }
}

/**
 * Extrair informações do vídeo sem baixar
 */
export async function getVideoInfo(url: string): Promise<{
  title: string;
  duration: number;
  thumbnail: string;
  platform: string;
}> {
  try {
    const platform = detectPlatform(url);
    console.log(`[Download] Obtendo informações de ${platform}`);

    // Em produção, usar yt-dlp -j para obter JSON
    // const command = `yt-dlp -j "${url}"`;
    // const output = execSync(command, { encoding: 'utf-8' });
    // const info = JSON.parse(output);

    // Simulação
    return {
      title: "Título do vídeo",
      duration: 600,
      thumbnail: "https://example.com/thumb.jpg",
      platform,
    };
  } catch (error) {
    console.error(`[Download] Erro ao obter informações:`, error);
    throw error;
  }
}

/**
 * Extrair áudio de vídeo para transcrição
 */
export async function extractAudio(
  videoUrl: string,
  outputKey: string
): Promise<string> {
  try {
    console.log(`[Download] Extraindo áudio do vídeo`);

    // Em produção, usar FFmpeg
    // ffmpeg -i input.mp4 -q:a 0 -map a output.mp3

    const audioUrl = `https://s3.amazonaws.com/dark-clips/${outputKey}`;
    console.log(`[Download] Áudio extraído: ${audioUrl}`);

    return audioUrl;
  } catch (error) {
    console.error(`[Download] Erro ao extrair áudio:`, error);
    throw error;
  }
}

/**
 * Converter vídeo para formato otimizado
 */
export async function optimizeVideo(
  videoUrl: string,
  outputKey: string,
  options?: {
    bitrate?: string;
    resolution?: string;
    codec?: string;
  }
): Promise<string> {
  try {
    console.log(`[Download] Otimizando vídeo`);

    // Em produção, usar FFmpeg com opções de compressão
    // ffmpeg -i input.mp4 -c:v libx264 -preset fast -crf 28 -c:a aac -b:a 128k output.mp4

    const optimizedUrl = `https://s3.amazonaws.com/dark-clips/${outputKey}`;
    console.log(`[Download] Vídeo otimizado: ${optimizedUrl}`);

    return optimizedUrl;
  } catch (error) {
    console.error(`[Download] Erro ao otimizar vídeo:`, error);
    throw error;
  }
}

/**
 * Obter lista de formatos disponíveis de um vídeo
 */
export async function getAvailableFormats(url: string): Promise<
  Array<{
    formatId: string;
    resolution: string;
    fps: number;
    filesize: number;
  }>
> {
  try {
    console.log(`[Download] Obtendo formatos disponíveis`);

    // Em produção, usar yt-dlp -F para listar formatos
    // const command = `yt-dlp -F "${url}"`;
    // const output = execSync(command, { encoding: 'utf-8' });

    // Simulação
    return [
      { formatId: "22", resolution: "1280x720", fps: 30, filesize: 500000000 },
      { formatId: "18", resolution: "640x360", fps: 30, filesize: 200000000 },
      { formatId: "43", resolution: "640x480", fps: 30, filesize: 300000000 },
    ];
  } catch (error) {
    console.error(`[Download] Erro ao obter formatos:`, error);
    throw error;
  }
}
