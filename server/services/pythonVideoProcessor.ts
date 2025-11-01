import { spawn } from "child_process";
import { join } from "path";
import { existsSync } from "fs";
import { tmpdir } from "os";

export interface ClipInfo {
  file: string;
  start: number;
  end: number;
  duration: number;
  score: number;
  analysis: {
    score: number;
    keyword_count: number;
    matched_keywords: string[];
    has_hook: boolean;
    has_cta: boolean;
  };
}

export interface ProcessingResult {
  success: boolean;
  url?: string;
  video_path?: string;
  transcription?: string;
  clips?: ClipInfo[];
  total_clips?: number;
  work_dir?: string;
  error?: string;
}

/**
 * Wrapper Node.js que chama o serviço Python para processar vídeos
 */
export async function processVideoWithPython(
  videoUrl: string,
  options: {
    numClips?: number;
    clipLength?: number;
    modelSize?: "tiny" | "base" | "small" | "medium" | "large";
    workDir?: string;
  } = {}
): Promise<ProcessingResult> {
  const {
    numClips = 5,
    clipLength = 60,
    modelSize = "base",
    workDir = join(tmpdir(), `video_processing_${Date.now()}`),
  } = options;

  return new Promise((resolve, reject) => {
    // Caminho para o script Python
    const pythonScript = join(
      __dirname,
      "videoProcessingService.py"
    );

    // Verificar se o script existe
    if (!existsSync(pythonScript)) {
      reject(
        new Error(
          `Script Python não encontrado: ${pythonScript}`
        )
      );
      return;
    }

    // Argumentos para o script Python
    const args = [
      "--url",
      videoUrl,
      "--num-clips",
      numClips.toString(),
      "--clip-length",
      clipLength.toString(),
      "--model-size",
      modelSize,
      "--work-dir",
      workDir,
      "--json", // Saída em JSON
    ];

    // Spawnar processo Python
    const pythonProcess = spawn("python3", [pythonScript, ...args], {
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 30 * 60 * 1000, // 30 minutos de timeout
    });

    let stdout = "";
    let stderr = "";

    // Capturar saída padrão
    pythonProcess.stdout?.on("data", (data) => {
      stdout += data.toString();
    });

    // Capturar erros
    pythonProcess.stderr?.on("data", (data) => {
      stderr += data.toString();
      console.error(`[Python] ${data}`);
    });

    // Quando o processo termina
    pythonProcess.on("close", (code) => {
      if (code !== 0) {
        reject(
          new Error(
            `Processo Python falhou com código ${code}: ${stderr}`
          )
        );
        return;
      }

      try {
        // Parsear saída JSON
        const result = JSON.parse(stdout) as ProcessingResult;
        resolve(result);
      } catch (error) {
        reject(
          new Error(
            `Erro ao parsear saída JSON do Python: ${error}`
          )
        );
      }
    });

    // Tratamento de erro do processo
    pythonProcess.on("error", (error) => {
      reject(
        new Error(
          `Erro ao spawnar processo Python: ${error.message}`
        )
      );
    });
  });
}

/**
 * Versão com timeout e tratamento de erro mais robusto
 */
export async function processVideoWithTimeout(
  videoUrl: string,
  timeoutMs: number = 30 * 60 * 1000, // 30 minutos
  options?: Parameters<typeof processVideoWithPython>[1]
): Promise<ProcessingResult> {
  return Promise.race([
    processVideoWithPython(videoUrl, options),
    new Promise<ProcessingResult>((_, reject) =>
      setTimeout(
        () =>
          reject(
            new Error(
              `Processamento de vídeo excedeu timeout de ${timeoutMs}ms`
            )
          ),
        timeoutMs
      )
    ),
  ]);
}

/**
 * Calcula score de viralidade baseado na análise do Python
 */
export function calculateViralityScore(clip: ClipInfo): number {
  const analysis = clip.analysis;

  // Score base da análise de palavras-chave
  let score = analysis.score;

  // Bônus se tem hook
  if (analysis.has_hook) {
    score = Math.min(100, score + 5);
  }

  // Bônus se tem CTA
  if (analysis.has_cta) {
    score = Math.min(100, score + 5);
  }

  return Math.round(score);
}

/**
 * Formata resultado do Python para o frontend
 */
export function formatProcessingResult(
  result: ProcessingResult
): {
  success: boolean;
  clips: Array<{
    id: string;
    startTime: number;
    endTime: number;
    duration: number;
    title: string;
    description: string;
    viralScore: number;
    previewUrl: string;
    format: string;
    patterns: string[];
    recommendations: string[];
    analysis: ClipInfo["analysis"];
  }>;
  error?: string;
} {
  if (!result.success || !result.clips) {
    return {
      success: false,
      clips: [],
      error: result.error || "Erro desconhecido no processamento",
    };
  }

  return {
    success: true,
    clips: result.clips.map((clip, index) => {
      const viralScore = calculateViralityScore(clip);
      const patterns = clip.analysis.matched_keywords.slice(0, 3);
      const recommendations: string[] = [];

      if (!clip.analysis.has_hook) {
        recommendations.push("Adicione um hook mais forte no início");
      }
      if (!clip.analysis.has_cta) {
        recommendations.push("Adicione um call-to-action no final");
      }
      if (clip.analysis.keyword_count < 3) {
        recommendations.push("Inclua mais palavras-chave relevantes");
      }

      return {
        id: `clip_${index}`,
        startTime: clip.start,
        endTime: clip.end,
        duration: clip.duration,
        title: `Clipe ${index + 1} - Score: ${viralScore}`,
        description: `Clipe gerado automaticamente com ${clip.analysis.keyword_count} palavras-chave virais`,
        viralScore,
        previewUrl: `file://${clip.file}`,
        format: "vertical",
        patterns,
        recommendations,
        analysis: clip.analysis,
      };
    }),
  };
}
