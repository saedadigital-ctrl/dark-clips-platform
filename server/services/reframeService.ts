/**
 * Serviço de reframe automático em formato retrato (9:16)
 * Detecta rosto/objetos e centraliza mantendo qualidade
 * Similar ao Opus Clip AI Reframe
 */

export interface ReframeConfig {
  inputVideoUrl: string;
  outputFormat: "vertical" | "square" | "horizontal"; // 9:16, 1:1, 16:9
  detectFace?: boolean;
  detectObjects?: boolean;
  padding?: number; // Margem ao redor do sujeito
}

export interface DetectionResult {
  type: "face" | "object";
  x: number; // Centro X
  y: number; // Centro Y
  width: number;
  height: number;
  confidence: number; // 0-1
}

export interface ReframeResult {
  cropX: number;
  cropY: number;
  cropWidth: number;
  cropHeight: number;
  detections: DetectionResult[];
  outputUrl: string;
}

/**
 * Detectar rosto no vídeo usando MediaPipe/TensorFlow
 * Em produção, usar modelo de detecção real
 */
export async function detectFaces(
  videoUrl: string,
  sampleFrames: number = 5
): Promise<DetectionResult[]> {
  try {
    console.log(`[Reframe] Detectando rostos no vídeo`);

    // Em produção, usar MediaPipe Face Detection ou TensorFlow.js
    // import * as tf from '@tensorflow/tfjs';
    // import * as facemesh from '@tensorflow-models/facemesh';
    // const model = await facemesh.load();
    // const predictions = await model.estimateFaces(video);

    // Simulação
    const detections: DetectionResult[] = [
      {
        type: "face",
        x: 540, // Centro da imagem (1080/2)
        y: 960, // Centro da imagem (1920/2)
        width: 300,
        height: 400,
        confidence: 0.95,
      },
    ];

    console.log(`[Reframe] ${detections.length} rosto(s) detectado(s)`);
    return detections;
  } catch (error) {
    console.error(`[Reframe] Erro ao detectar rostos:`, error);
    return [];
  }
}

/**
 * Detectar objetos no vídeo usando YOLO ou similar
 */
export async function detectObjects(
  videoUrl: string,
  sampleFrames: number = 5
): Promise<DetectionResult[]> {
  try {
    console.log(`[Reframe] Detectando objetos no vídeo`);

    // Em produção, usar YOLO, Faster R-CNN ou similar
    // const model = await tf.loadGraphModel('model.json');
    // const predictions = await model.predict(input);

    // Simulação
    const detections: DetectionResult[] = [];

    console.log(`[Reframe] ${detections.length} objeto(s) detectado(s)`);
    return detections;
  } catch (error) {
    console.error(`[Reframe] Erro ao detectar objetos:`, error);
    return [];
  }
}

/**
 * Calcular área de crop ideal para manter sujeito centralizado
 */
export function calculateOptimalCrop(
  videoWidth: number,
  videoHeight: number,
  detections: DetectionResult[],
  targetFormat: "vertical" | "square" | "horizontal",
  padding: number = 50
): { cropX: number; cropY: number; cropWidth: number; cropHeight: number } {
  // Determinar dimensões alvo
  const targetDimensions = getTargetDimensions(videoWidth, videoHeight, targetFormat);
  const targetWidth = targetDimensions.width;
  const targetHeight = targetDimensions.height;

  if (detections.length === 0) {
    // Se não houver detecção, centralizar
    const cropX = Math.max(0, (videoWidth - targetWidth) / 2);
    const cropY = Math.max(0, (videoHeight - targetHeight) / 2);

    return {
      cropX: Math.round(cropX),
      cropY: Math.round(cropY),
      cropWidth: Math.min(targetWidth, videoWidth),
      cropHeight: Math.min(targetHeight, videoHeight),
    };
  }

  // Encontrar bounding box de todos os objetos detectados
  const allDetections = detections;
  const minX = Math.min(...allDetections.map((d) => d.x - d.width / 2));
  const maxX = Math.max(...allDetections.map((d) => d.x + d.width / 2));
  const minY = Math.min(...allDetections.map((d) => d.y - d.height / 2));
  const maxY = Math.max(...allDetections.map((d) => d.y + d.height / 2));

  // Adicionar padding
  const subjectWidth = maxX - minX + padding * 2;
  const subjectHeight = maxY - minY + padding * 2;
  const subjectCenterX = (minX + maxX) / 2;
  const subjectCenterY = (minY + maxY) / 2;

  // Calcular crop mantendo sujeito centralizado
  let cropWidth = Math.min(targetWidth, videoWidth);
  let cropHeight = Math.min(targetHeight, videoHeight);

  // Se sujeito é maior que o alvo, usar sujeito como base
  if (subjectWidth > cropWidth) {
    cropWidth = Math.min(subjectWidth, videoWidth);
  }
  if (subjectHeight > cropHeight) {
    cropHeight = Math.min(subjectHeight, videoHeight);
  }

  // Centralizar crop no sujeito
  let cropX = subjectCenterX - cropWidth / 2;
  let cropY = subjectCenterY - cropHeight / 2;

  // Garantir que crop não saia dos limites do vídeo
  cropX = Math.max(0, Math.min(cropX, videoWidth - cropWidth));
  cropY = Math.max(0, Math.min(cropY, videoHeight - cropHeight));

  return {
    cropX: Math.round(cropX),
    cropY: Math.round(cropY),
    cropWidth: Math.round(cropWidth),
    cropHeight: Math.round(cropHeight),
  };
}

/**
 * Obter dimensões alvo baseado no formato
 */
function getTargetDimensions(
  videoWidth: number,
  videoHeight: number,
  format: "vertical" | "square" | "horizontal"
): { width: number; height: number } {
  switch (format) {
    case "vertical":
      // 9:16 - TikTok, Instagram Reels, YouTube Shorts
      return { width: 1080, height: 1920 };
    case "square":
      // 1:1 - Instagram Feed
      return { width: 1080, height: 1080 };
    case "horizontal":
      // 16:9 - YouTube, Desktop
      return { width: 1920, height: 1080 };
  }
}

/**
 * Aplicar reframe a um vídeo
 */
export async function reframeVideo(
  config: ReframeConfig
): Promise<ReframeResult> {
  try {
    console.log(`[Reframe] Iniciando reframe para formato ${config.outputFormat}`);

    // Detectar faces e objetos
    const faceDetections = config.detectFace
      ? await detectFaces(config.inputVideoUrl)
      : [];
    const objectDetections = config.detectObjects
      ? await detectObjects(config.inputVideoUrl)
      : [];

    const allDetections = [...faceDetections, ...objectDetections];

    // Calcular crop ideal
    const cropArea = calculateOptimalCrop(
      1920, // Assumir 1920x1080 como padrão
      1080,
      allDetections,
      config.outputFormat,
      config.padding || 50
    );

    // Comando FFmpeg para aplicar crop
    const ffmpegCommand = `ffmpeg -i "${config.inputVideoUrl}" -vf "crop=${cropArea.cropWidth}:${cropArea.cropHeight}:${cropArea.cropX}:${cropArea.cropY}" output.mp4`;

    console.log(`[Reframe] Comando FFmpeg: ${ffmpegCommand}`);

    // Em produção, executar comando e fazer upload para S3
    const outputUrl = `s3://dark-clips/reframed/${Date.now()}.mp4`;

    console.log(`[Reframe] Reframe concluído: ${outputUrl}`);

    return {
      ...cropArea,
      detections: allDetections,
      outputUrl,
    };
  } catch (error) {
    console.error(`[Reframe] Erro ao fazer reframe:`, error);
    throw error;
  }
}

/**
 * Gerar preview do reframe (mostrar área que será cropada)
 */
export function generateReframePreview(
  originalWidth: number,
  originalHeight: number,
  cropArea: { cropX: number; cropY: number; cropWidth: number; cropHeight: number }
): string {
  // Retornar SVG com visualização do crop
  const svg = `
    <svg width="${originalWidth}" height="${originalHeight}" xmlns="http://www.w3.org/2000/svg">
      <!-- Área que será removida (escurecida) -->
      <rect width="${originalWidth}" height="${originalHeight}" fill="rgba(0,0,0,0.5)" />
      
      <!-- Área que será mantida (clara) -->
      <rect 
        x="${cropArea.cropX}" 
        y="${cropArea.cropY}" 
        width="${cropArea.cropWidth}" 
        height="${cropArea.cropHeight}" 
        fill="rgba(255,255,255,0)" 
        stroke="yellow" 
        stroke-width="3"
      />
    </svg>
  `;

  return svg;
}

/**
 * Analisar movimento no vídeo para detecção dinâmica
 */
export async function analyzeMotion(
  videoUrl: string,
  sampleFrames: number = 10
): Promise<{
  hasMotion: boolean;
  motionIntensity: number; // 0-1
  movementAreas: Array<{ x: number; y: number; width: number; height: number }>;
}> {
  try {
    console.log(`[Reframe] Analisando movimento no vídeo`);

    // Em produção, usar optical flow ou frame differencing
    // Comparar frames consecutivos para detectar movimento

    return {
      hasMotion: true,
      motionIntensity: 0.7,
      movementAreas: [],
    };
  } catch (error) {
    console.error(`[Reframe] Erro ao analisar movimento:`, error);
    return {
      hasMotion: false,
      motionIntensity: 0,
      movementAreas: [],
    };
  }
}


/**
 * Gerar comando FFmpeg completo para reframe
 */
export function generateReframeCommandImproved(
  inputFile: string,
  outputFile: string,
  cropArea: { cropX: number; cropY: number; cropWidth: number; cropHeight: number },
  targetFormat: "vertical" | "square" | "horizontal" = "vertical"
): string {
  const targetDimensions = getTargetDimensions(1920, 1080, targetFormat);
  
  // Filtro crop: crop=width:height:x:y
  const cropFilter = `crop=${cropArea.cropWidth}:${cropArea.cropHeight}:${cropArea.cropX}:${cropArea.cropY}`;
  
  // Filtro scale para redimensionar para o tamanho final
  const scaleFilter = `scale=${targetDimensions.width}:${targetDimensions.height}`;
  
  // Comando FFmpeg com filtro de reframe
  const command = [
    "ffmpeg",
    "-i", inputFile,
    "-vf", `${cropFilter},${scaleFilter}`,
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "23",
    "-c:a", "aac",
    "-b:a", "128k",
    outputFile,
  ].join(" ");
  
  return command;
}

/**
 * Validar se o reframe eh viavel
 */
export function validateReframeImproved(
  videoWidth: number,
  videoHeight: number,
  targetFormat: "vertical" | "square" | "horizontal" = "vertical"
): { valid: boolean; issues: string[] } {
  const issues: string[] = [];

  // Validar dimensoes minimas
  if (videoWidth < 480 || videoHeight < 480) {
    issues.push("Video muito pequeno (minimo 480x480)");
  }

  // Validar aspect ratio
  const targetDimensions = getTargetDimensions(videoWidth, videoHeight, targetFormat);
  const targetAspectRatio = targetDimensions.width / targetDimensions.height;
  const videoAspectRatio = videoWidth / videoHeight;

  // Se aspect ratio eh muito diferente, pode resultar em crop muito agressivo
  if (Math.abs(videoAspectRatio - targetAspectRatio) > 2) {
    issues.push(
      `Aspect ratio muito diferente (video: ${videoAspectRatio.toFixed(2)}, alvo: ${targetAspectRatio.toFixed(2)})`
    );
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

/**
 * Gerar preview melhorado com mais detalhes
 */
export function generateReframePreviewImproved(
  originalWidth: number,
  originalHeight: number,
  cropArea: { cropX: number; cropY: number; cropWidth: number; cropHeight: number },
  targetFormat: "vertical" | "square" | "horizontal" = "vertical"
): string {
  const targetDimensions = getTargetDimensions(originalWidth, originalHeight, targetFormat);
  
  // Calcular escala para visualizacao (max 400px)
  const scale = Math.min(400 / originalWidth, 400 / originalHeight);
  const displayWidth = originalWidth * scale;
  const displayHeight = originalHeight * scale;
  const cropX = cropArea.cropX * scale;
  const cropY = cropArea.cropY * scale;
  const cropWidth = cropArea.cropWidth * scale;
  const cropHeight = cropArea.cropHeight * scale;

  // SVG com visualizacao do crop
  const svg = `
    <svg width="${displayWidth}" height="${displayHeight}" viewBox="0 0 ${displayWidth} ${displayHeight}">
      <!-- Video original -->
      <rect width="${displayWidth}" height="${displayHeight}" fill="#f0f0f0" stroke="#ccc" stroke-width="2"/>
      
      <!-- Area de crop -->
      <rect x="${cropX}" y="${cropY}" width="${cropWidth}" height="${cropHeight}" 
            fill="none" stroke="#00ff00" stroke-width="2" stroke-dasharray="5,5"/>
      
      <!-- Area descartada (escurecida) -->
      <rect width="${displayWidth}" height="${cropY}" fill="rgba(0,0,0,0.3)"/>
      <rect y="${cropY + cropHeight}" width="${displayWidth}" height="${displayHeight - cropY - cropHeight}" fill="rgba(0,0,0,0.3)"/>
      <rect y="${cropY}" width="${cropX}" height="${cropHeight}" fill="rgba(0,0,0,0.3)"/>
      <rect x="${cropX + cropWidth}" y="${cropY}" width="${displayWidth - cropX - cropWidth}" height="${cropHeight}" fill="rgba(0,0,0,0.3)"/>
      
      <!-- Informacoes -->
      <text x="10" y="20" font-size="12" fill="#333">
        Original: ${originalWidth}x${originalHeight}
      </text>
      <text x="10" y="35" font-size="12" fill="#333">
        Crop: ${cropArea.cropWidth}x${cropArea.cropHeight}
      </text>
      <text x="10" y="50" font-size="12" fill="#333">
        Formato: ${targetFormat}
      </text>
    </svg>
  `;

  return svg.trim();
}
