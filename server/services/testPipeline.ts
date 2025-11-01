/**
 * testPipeline.ts
 * 
 * Script de teste para validar o pipeline completo de processamento de vídeos.
 * Testa cada etapa: download → transcrição → seleção → corte → análise
 */

import { processVideoWithTimeout, formatProcessingResult } from "./pythonVideoProcessor";
import { analyzeViralMoments } from "./viralMomentDetector";
import * as fs from "fs";
import * as path from "path";

interface TestResult {
  name: string;
  passed: boolean;
  duration: number;
  error?: string;
  details?: any;
}

const results: TestResult[] = [];

/**
 * Log com timestamp
 */
function log(message: string, level: "INFO" | "ERROR" | "SUCCESS" = "INFO") {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level}]`;
  console.log(`${prefix} ${message}`);
}

/**
 * Teste 1: Validar wrapper Python
 */
async function testPythonWrapper(): Promise<TestResult> {
  const testName = "Python Wrapper Initialization";
  const startTime = Date.now();

  try {
    log(`Iniciando teste: ${testName}`);

    // Verificar se o script Python existe
    const pythonScript = path.join(__dirname, "videoProcessingService.py");
    if (!fs.existsSync(pythonScript)) {
      throw new Error(`Script Python não encontrado: ${pythonScript}`);
    }

    log(`✓ Script Python encontrado: ${pythonScript}`);

    const duration = Date.now() - startTime;
    return {
      name: testName,
      passed: true,
      duration,
      details: {
        pythonScript,
        exists: true,
      },
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    log(`✗ Erro no teste: ${error}`, "ERROR");
    return {
      name: testName,
      passed: false,
      duration,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Teste 2: Validar detecção de momentos virais
 */
async function testViralMomentDetection(): Promise<TestResult> {
  const testName = "Viral Moment Detection";
  const startTime = Date.now();

  try {
    log(`Iniciando teste: ${testName}`);

    // Dados de teste
    const testSegments = [
      {
        start: 0,
        end: 3,
        text: "Você não vai acreditar no que vou mostrar agora!",
      },
      {
        start: 3,
        end: 6,
        text: "Este é um segredo incrível que poucos conhecem.",
      },
      {
        start: 6,
        end: 10,
        text: "Mas espera aí, tem mais uma coisa importante.",
      },
      {
        start: 10,
        end: 15,
        text: "Aprenda este hack simples que vai mudar sua vida.",
      },
      {
        start: 15,
        end: 20,
        text: "Agora clique no botão abaixo para mais informações.",
      },
    ];

    // Analisar momentos virais
    const analysis = analyzeViralMoments(testSegments);

    log(`✓ Análise concluída`);
    log(`  - Momentos detectados: ${analysis.moments.length}`);
    log(`  - Score geral: ${analysis.overallScore}/100`);
    log(`  - Hooks: ${analysis.moments.filter((m) => m.type === "hook").length}`);
    log(`  - CTAs: ${analysis.moments.filter((m) => m.type === "cta").length}`);

    if (analysis.moments.length === 0) {
      throw new Error("Nenhum momento viral foi detectado");
    }

    const duration = Date.now() - startTime;
    return {
      name: testName,
      passed: true,
      duration,
      details: {
        momentosDetectados: analysis.moments.length,
        scoreGeral: analysis.overallScore,
        topMomentos: analysis.topMoments.length,
        fatores: analysis.viralityFactors,
      },
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    log(`✗ Erro no teste: ${error}`, "ERROR");
    return {
      name: testName,
      passed: false,
      duration,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Teste 3: Validar formatação de resultado
 */
async function testResultFormatting(): Promise<TestResult> {
  const testName = "Result Formatting";
  const startTime = Date.now();

  try {
    log(`Iniciando teste: ${testName}`);

    // Simular resultado do Python
    const mockResult = {
      success: true,
      url: "https://www.youtube.com/watch?v=test",
      video_path: "/tmp/video.mp4",
      transcription: "Este é um teste de transcrição",
      clips: [
        {
          file: "/tmp/clip_0.mp4",
          start: 0,
          end: 60,
          duration: 60,
          score: 85,
          analysis: {
            score: 85,
            keyword_count: 3,
            matched_keywords: ["incrível", "segredo"],
            has_hook: true,
            has_cta: false,
          },
        },
      ],
      total_clips: 1,
      work_dir: "/tmp/work",
    };

    // Formatar resultado
    const formatted = formatProcessingResult(mockResult);

    log(`✓ Resultado formatado com sucesso`);
    log(`  - Sucesso: ${formatted.success}`);
    log(`  - Clipes: ${formatted.clips.length}`);

    if (!formatted.success || formatted.clips.length === 0) {
      throw new Error("Formatação resultou em dados inválidos");
    }

    const duration = Date.now() - startTime;
    return {
      name: testName,
      passed: true,
      duration,
      details: {
        clipsFormatados: formatted.clips.length,
        primeiroClip: formatted.clips[0],
      },
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    log(`✗ Erro no teste: ${error}`, "ERROR");
    return {
      name: testName,
      passed: false,
      duration,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Teste 4: Testar com vídeo real (opcional)
 */
async function testWithRealVideo(videoUrl: string): Promise<TestResult> {
  const testName = `Real Video Processing: ${videoUrl}`;
  const startTime = Date.now();

  try {
    log(`Iniciando teste: ${testName}`);
    log(`⏳ Processando vídeo... (pode levar vários minutos)`);

    // Processar vídeo com timeout de 5 minutos para teste
    const result = await processVideoWithTimeout(videoUrl, 5 * 60 * 1000, {
      numClips: 3,
      clipLength: 60,
      modelSize: "tiny", // Usar modelo pequeno para teste rápido
    });

    const formatted = formatProcessingResult(result);

    if (!formatted.success) {
      throw new Error(`Processamento falhou: ${formatted.error}`);
    }

    log(`✓ Vídeo processado com sucesso`);
    log(`  - Clipes gerados: ${formatted.clips.length}`);
    formatted.clips.forEach((clip, i) => {
      log(`    Clipe ${i + 1}: ${clip.title} (score: ${clip.viralScore})`);
    });

    const duration = Date.now() - startTime;
    return {
      name: testName,
      passed: true,
      duration,
      details: {
        clipsGerados: formatted.clips.length,
        scoresMedios: Math.round(
          formatted.clips.reduce((sum, c) => sum + c.viralScore, 0) /
            formatted.clips.length
        ),
      },
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    log(`✗ Erro no teste: ${error}`, "ERROR");
    return {
      name: testName,
      passed: false,
      duration,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Executar todos os testes
 */
async function runAllTests(videoUrl?: string) {
  log("=".repeat(80));
  log("INICIANDO TESTES DO PIPELINE DE PROCESSAMENTO DE VÍDEOS");
  log("=".repeat(80));

  // Teste 1: Wrapper Python
  results.push(await testPythonWrapper());

  // Teste 2: Detecção de momentos virais
  results.push(await testViralMomentDetection());

  // Teste 3: Formatação de resultado
  results.push(await testResultFormatting());

  // Teste 4: Vídeo real (se fornecido)
  if (videoUrl) {
    results.push(await testWithRealVideo(videoUrl));
  }

  // Resumo dos resultados
  log("\n" + "=".repeat(80));
  log("RESUMO DOS TESTES");
  log("=".repeat(80));

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  const totalDuration = results.reduce((sum, r) => sum + r.duration, 0);

  results.forEach((result) => {
    const status = result.passed ? "✓ PASSOU" : "✗ FALHOU";
    const duration = `${result.duration}ms`;
    log(`${status} | ${result.name} (${duration})`);

    if (result.error) {
      log(`  Erro: ${result.error}`);
    }

    if (result.details) {
      Object.entries(result.details).forEach(([key, value]) => {
        log(`  ${key}: ${JSON.stringify(value)}`);
      });
    }
  });

  log("\n" + "-".repeat(80));
  log(`Total: ${results.length} testes | Passou: ${passed} | Falhou: ${failed}`);
  log(`Tempo total: ${totalDuration}ms`);
  log("-".repeat(80));

  // Retornar código de saída apropriado
  process.exit(failed > 0 ? 1 : 0);
}

// Executar testes
const videoUrl = process.argv[2];
if (videoUrl && !videoUrl.startsWith("--")) {
  log(`Usando vídeo de teste: ${videoUrl}`);
  runAllTests(videoUrl);
} else {
  log("Executando testes básicos (sem vídeo real)");
  log("Para testar com vídeo real, execute:");
  log("  npx ts-node server/services/testPipeline.ts <URL_DO_VIDEO>");
  runAllTests();
}
