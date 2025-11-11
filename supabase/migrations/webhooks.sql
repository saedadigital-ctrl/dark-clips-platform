-- Tabela de Webhooks
CREATE TABLE IF NOT EXISTS webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INT NOT NULL,
  url VARCHAR(2048) NOT NULL,
  events TEXT[] NOT NULL DEFAULT ARRAY['job.completed'],
  active BOOLEAN NOT NULL DEFAULT true,
  secret VARCHAR(256),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_webhooks_user_id ON webhooks(user_id);
CREATE INDEX IF NOT EXISTS idx_webhooks_active ON webhooks(active);

-- Tabela de Notificações
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INT NOT NULL,
  webhook_id UUID,
  event VARCHAR(50) NOT NULL,
  job_id VARCHAR(256),
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  payload JSONB,
  error_message TEXT,
  retry_count INT DEFAULT 0,
  max_retries INT DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (webhook_id) REFERENCES webhooks(id) ON DELETE CASCADE
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_webhook_id ON notifications(webhook_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_job_id ON notifications(job_id);

-- Tabela de Jobs de Processamento
CREATE TABLE IF NOT EXISTS processing_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INT NOT NULL,
  video_url VARCHAR(2048) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  progress INT DEFAULT 0,
  total_clips INT,
  generated_clips JSONB,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_processing_jobs_user_id ON processing_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_processing_jobs_status ON processing_jobs(status);
CREATE INDEX IF NOT EXISTS idx_processing_jobs_created_at ON processing_jobs(created_at DESC);

-- Tabela de Logs de Webhooks
CREATE TABLE IF NOT EXISTS webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID NOT NULL,
  notification_id UUID,
  event VARCHAR(50) NOT NULL,
  request_body JSONB,
  response_status INT,
  response_body TEXT,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (webhook_id) REFERENCES webhooks(id) ON DELETE CASCADE,
  FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_webhook_logs_webhook_id ON webhook_logs(webhook_id);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at ON webhook_logs(created_at DESC);

-- Habilitar RLS (Row Level Security)
ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE processing_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_logs ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para webhooks
CREATE POLICY "Users can view their own webhooks"
  ON webhooks FOR SELECT
  USING (user_id = (SELECT id FROM users WHERE openId = current_user_id()));

CREATE POLICY "Users can create webhooks"
  ON webhooks FOR INSERT
  WITH CHECK (user_id = (SELECT id FROM users WHERE openId = current_user_id()));

CREATE POLICY "Users can update their own webhooks"
  ON webhooks FOR UPDATE
  USING (user_id = (SELECT id FROM users WHERE openId = current_user_id()));

CREATE POLICY "Users can delete their own webhooks"
  ON webhooks FOR DELETE
  USING (user_id = (SELECT id FROM users WHERE openId = current_user_id()));

-- Políticas de RLS para notifications
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (user_id = (SELECT id FROM users WHERE openId = current_user_id()));

-- Políticas de RLS para processing_jobs
CREATE POLICY "Users can view their own jobs"
  ON processing_jobs FOR SELECT
  USING (user_id = (SELECT id FROM users WHERE openId = current_user_id()));

CREATE POLICY "Users can create jobs"
  ON processing_jobs FOR INSERT
  WITH CHECK (user_id = (SELECT id FROM users WHERE openId = current_user_id()));

-- Políticas de RLS para webhook_logs
CREATE POLICY "Users can view logs for their webhooks"
  ON webhook_logs FOR SELECT
  USING (webhook_id IN (
    SELECT id FROM webhooks WHERE user_id = (SELECT id FROM users WHERE openId = current_user_id())
  ));
