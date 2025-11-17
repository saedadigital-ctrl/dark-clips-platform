import winston from 'winston';

/**
 * Função para sanitizar URLs (remove query params e fragmentos)
 */
export const sanitizeUrl = (url: string): string => {
  try {
    const parsed = new URL(url);
    // Remover query parameters e fragmentos
    return `${parsed.protocol}//${parsed.hostname}${parsed.pathname}`;
  } catch {
    return '[URL inválida]';
  }
};

/**
 * Função para sanitizar dados sensíveis
 */
export const sanitizeData = (data: any): any => {
  if (!data) return data;

  const sanitized = { ...data };

  // Sanitizar URLs
  if (sanitized.url) {
    sanitized.url = sanitizeUrl(sanitized.url);
  }
  if (sanitized.videoUrl) {
    sanitized.videoUrl = sanitizeUrl(sanitized.videoUrl);
  }
  if (sanitized.webhookUrl) {
    sanitized.webhookUrl = sanitizeUrl(sanitized.webhookUrl);
  }

  // Remover tokens e senhas
  if (sanitized.token) {
    sanitized.token = '[REDACTED]';
  }
  if (sanitized.password) {
    sanitized.password = '[REDACTED]';
  }
  if (sanitized.apiKey) {
    sanitized.apiKey = '[REDACTED]';
  }
  if (sanitized.accessToken) {
    sanitized.accessToken = '[REDACTED]';
  }
  if (sanitized.refreshToken) {
    sanitized.refreshToken = '[REDACTED]';
  }

  return sanitized;
};

/**
 * Criar logger com Winston
 */
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'dark-clips' },
  transports: [
    // Escrever erros em arquivo separado
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
    }),
    // Escrever todos os logs em arquivo
    new winston.transports.File({
      filename: 'logs/combined.log',
    }),
  ],
});

// Adicionar console em desenvolvimento
if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    })
  );
}

/**
 * Exportar funções de log com sanitização automática
 */
export const log = {
  info: (message: string, data?: any) => {
    logger.info(message, { data: sanitizeData(data) });
  },

  error: (message: string, error?: any) => {
    logger.error(message, { error: sanitizeData(error) });
  },

  warn: (message: string, data?: any) => {
    logger.warn(message, { data: sanitizeData(data) });
  },

  debug: (message: string, data?: any) => {
    if (process.env.NODE_ENV === 'development') {
      logger.debug(message, { data: sanitizeData(data) });
    }
  },
};
