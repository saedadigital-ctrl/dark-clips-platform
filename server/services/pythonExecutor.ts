import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';

interface PythonResult {
  success: boolean;
  data?: any;
  error?: string;
  stderr?: string;
}

/**
 * Executa um script Python e retorna o resultado como JSON
 * @param scriptPath Caminho absoluto do script Python
 * @param args Argumentos para passar ao script
 * @param timeout Timeout em ms (padrão: 30 minutos)
 * @returns Resultado do script Python
 */
export async function executePython(
  scriptPath: string,
  args: string[] = [],
  timeout: number = 30 * 60 * 1000
): Promise<PythonResult> {
  return new Promise((resolve) => {
    const python: ChildProcess = spawn('python3', [scriptPath, ...args]);

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    // Timeout handler
    const timeoutHandle = setTimeout(() => {
      timedOut = true;
      console.error('[Python] Timeout apos', timeout, 'ms');
      python.kill('SIGTERM');
      resolve({
        success: false,
        error: `Timeout: Python nao respondeu em ${timeout}ms`,
        stderr: 'Processo foi interrompido por timeout',
      });
    }, timeout);

    python.stdout?.on('data', (data: Buffer) => {
      stdout += data.toString();
    });

    python.stderr?.on('data', (data: Buffer) => {
      stderr += data.toString();
      console.error('[Python stderr]', data.toString());
    });

    python.on('error', (error: Error) => {
      clearTimeout(timeoutHandle);
      if (timedOut) return;
      console.error('[Python error]', error);
      resolve({
        success: false,
        error: `Erro ao executar Python: ${error.message}`,
        stderr: stderr || error.message,
      });
    });

    python.on('close', (code: number | null) => {
      clearTimeout(timeoutHandle);
      if (timedOut) return;
      
      if (code === 0) {
        try {
          const result = JSON.parse(stdout);
          resolve({
            success: true,
            data: result,
          });
        } catch (e) {
          console.error('[Parse error]', e);
          resolve({
            success: false,
            error: 'Erro ao fazer parse da resposta Python',
            stderr: stdout,
          });
        }
      } else if (code === null) {
        resolve({
          success: false,
          error: 'Processo Python foi terminado',
          stderr,
        });
      } else {
        resolve({
          success: false,
          error: `Python saiu com codigo ${code}`,
          stderr,
        });
      }
    });
  });
}

/**
 * Processa um vídeo usando o serviço Python real
 * @param videoUrl URL do vídeo
 * @param numberOfClips Número de clipes a gerar
 * @param outputDir Diretório para salvar clipes (opcional)
 * @returns Dados dos clipes gerados
 */
export async function processVideoWithPython(
  videoUrl: string,
  numberOfClips: number = 5,
  outputDir?: string
): Promise<PythonResult> {
  const scriptPath = path.join(
    process.cwd(),
    'server/services/videoProcessingService.py'
  );

  // Verificar se o script existe
  try {
    await fs.access(scriptPath);
  } catch {
    return {
      success: false,
      error: `Script Python não encontrado em ${scriptPath}`,
    };
  }

  // Preparar argumentos
  const args = [
    '--url',
    videoUrl,
    '--num-clips',
    numberOfClips.toString(),
    '--model-size',
    'tiny', // Modelo mais rápido para testes
    '--clip-length',
    '30', // Clipes de 30 segundos
    '--json', // Saída em JSON
  ];

  if (outputDir) {
    args.push('--work-dir', outputDir);
  }

  console.log('[Python] Executando:', scriptPath, args);

  // Executar Python com timeout de 30 minutos
  return executePython(scriptPath, args, 30 * 60 * 1000);
}

/**
 * Processa um vídeo com fallback para mock data se Python falhar
 * @param videoUrl URL do vídeo
 * @param numberOfClips Número de clipes a gerar
 * @param fallbackFn Função de fallback para mock data
 * @returns Dados dos clipes gerados (real ou mock)
 */
export async function processVideoWithFallback(
  videoUrl: string,
  numberOfClips: number = 5,
  fallbackFn: () => Promise<any>
): Promise<any> {
  console.log('[Processor] ========== TENTANDO PROCESSAR COM PYTHON ==========');
  console.log('[Processor] URL:', videoUrl);
  console.log('[Processor] Número de clipes:', numberOfClips);

  const result = await processVideoWithPython(videoUrl, numberOfClips);

  console.log('[Processor] Resultado do Python:');
  console.log('[Processor] - Success:', result.success);
  console.log('[Processor] - Error:', result.error);
  console.log('[Processor] - Data:', result.data ? 'Presente' : 'Ausente');

  if (result.success && result.data) {
    console.log('[Processor] ========== SUCESSO! USANDO DADOS REAIS ==========');
    console.log('[Processor] Clipes gerados:', result.data.clipsGenerated?.length || 0);
    return result.data;
  }

  console.warn('[Processor] ========== PYTHON FALHOU ==========');
  console.warn('[Processor] Erro:', result.error);
  console.log('[Processor] Usando fallback com mock data');

  return fallbackFn();
}

/**
 * Valida se Python e dependências estão disponíveis
 * @returns true se tudo está pronto, false caso contrário
 */
export async function validatePythonSetup(): Promise<{
  valid: boolean;
  python: boolean;
  ffmpeg: boolean;
  whisper: boolean;
  pytube: boolean;
  errors: string[];
}> {
  const errors: string[] = [];
  let python = false;
  let ffmpeg = false;
  let whisper = false;
  let pytube = false;

  // Verificar Python
  try {
    const result = await executePython('-c', [
      'import sys; print(sys.version)',
    ]);
    if (result.success) {
      python = true;
      console.log('[Validation] Python OK');
    } else {
      errors.push('Python não encontrado');
    }
  } catch (e) {
    errors.push('Erro ao verificar Python');
  }

  // Verificar FFmpeg
  try {
    const result = await executePython('-c', [
      'import subprocess; subprocess.run(["ffmpeg", "-version"], check=True, capture_output=True)',
    ]);
    if (result.success) {
      ffmpeg = true;
      console.log('[Validation] FFmpeg OK');
    } else {
      errors.push('FFmpeg não encontrado');
    }
  } catch (e) {
    errors.push('Erro ao verificar FFmpeg');
  }

  // Verificar Whisper
  try {
    const result = await executePython('-c', ['import whisper; print("OK")']);
    if (result.success) {
      whisper = true;
      console.log('[Validation] Whisper OK');
    } else {
      errors.push('Whisper não instalado');
    }
  } catch (e) {
    errors.push('Erro ao verificar Whisper');
  }

  // Verificar pytube
  try {
    const result = await executePython('-c', ['import pytube; print("OK")']);
    if (result.success) {
      pytube = true;
      console.log('[Validation] pytube OK');
    } else {
      errors.push('pytube não instalado');
    }
  } catch (e) {
    errors.push('Erro ao verificar pytube');
  }

  return {
    valid: python && ffmpeg && whisper && pytube,
    python,
    ffmpeg,
    whisper,
    pytube,
    errors,
  };
}
