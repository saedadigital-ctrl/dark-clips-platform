-- Tabela de logs de webhooks
CREATE TABLE IF NOT EXISTS webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  response_status INTEGER,
  response_body TEXT,
  error_message TEXT,
  attempt_number INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Índices para melhorar performance de consultas
  INDEX idx_webhook_logs_webhook_id (webhook_id),
  INDEX idx_webhook_logs_user_id (user_id),
  INDEX idx_webhook_logs_created_at (created_at DESC),
  INDEX idx_webhook_logs_status (response_status)
);

-- Row Level Security
ALTER TABLE webhook_logs ENABLE ROW LEVEL SECURITY;

-- Política: usuários podem ver apenas seus próprios logs
CREATE POLICY "Users can view their own webhook logs"
  ON webhook_logs
  FOR SELECT
  USING (auth.uid()::TEXT = user_id);

-- Política: sistema pode inserir logs
CREATE POLICY "System can insert webhook logs"
  ON webhook_logs
  FOR INSERT
  WITH CHECK (true);

-- Comentários
COMMENT ON TABLE webhook_logs IS 'Histórico de tentativas de envio de webhooks';
COMMENT ON COLUMN webhook_logs.webhook_id IS 'ID do webhook que foi disparado';
COMMENT ON COLUMN webhook_logs.event_type IS 'Tipo de evento que disparou o webhook';
COMMENT ON COLUMN webhook_logs.payload IS 'Dados enviados no webhook';
COMMENT ON COLUMN webhook_logs.response_status IS 'Código HTTP da resposta';
COMMENT ON COLUMN webhook_logs.response_body IS 'Corpo da resposta do webhook';
COMMENT ON COLUMN webhook_logs.error_message IS 'Mensagem de erro se houver';
COMMENT ON COLUMN webhook_logs.attempt_number IS 'Número da tentativa (para retries)';
