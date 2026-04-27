-- ═══════════════════════════════════════════════════════════
-- ShipKit v2 — Additional Schema (sk_ prefixed)
-- Run AFTER the initial supabase-schema.sql
-- Adds: email logs, webhook failures, dunning, trials
-- ═══════════════════════════════════════════════════════════

-- ── Email Logs ──
CREATE TABLE IF NOT EXISTS sk_email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient TEXT NOT NULL,
  template TEXT NOT NULL,
  subject TEXT,
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'bounced')),
  error TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── Webhook Failure Log ──
CREATE TABLE IF NOT EXISTS sk_webhook_failures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  error_message TEXT,
  raw_payload JSONB,
  retry_count INTEGER DEFAULT 0,
  resolved BOOLEAN DEFAULT false,
  failed_at TIMESTAMPTZ DEFAULT now()
);

-- ── Processed Webhook Events (idempotency) ──
CREATE TABLE IF NOT EXISTS sk_processed_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processed_at TIMESTAMPTZ DEFAULT now()
);

-- ── Add dunning/trial columns to organizations ──
ALTER TABLE sk_organizations ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'current'
  CHECK (payment_status IN ('current', 'past_due', 'suspended', 'cancelled'));
ALTER TABLE sk_organizations ADD COLUMN IF NOT EXISTS grace_period_ends TIMESTAMPTZ;
ALTER TABLE sk_organizations ADD COLUMN IF NOT EXISTS dunning_reminder_sent BOOLEAN DEFAULT false;
ALTER TABLE sk_organizations ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
ALTER TABLE sk_organizations ADD COLUMN IF NOT EXISTS is_trial BOOLEAN DEFAULT false;
ALTER TABLE sk_organizations ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN DEFAULT false;

-- ── Add email tracking columns to users ──
ALTER TABLE sk_users ADD COLUMN IF NOT EXISTS usage_warning_sent_at TIMESTAMPTZ;
ALTER TABLE sk_users ADD COLUMN IF NOT EXISTS limit_email_sent_at TIMESTAMPTZ;
ALTER TABLE sk_users ADD COLUMN IF NOT EXISTS welcome_email_sent BOOLEAN DEFAULT false;

-- ── RLS ──
ALTER TABLE sk_email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sk_webhook_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE sk_processed_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "SK Service full email_logs" ON sk_email_logs FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "SK Admin read email_logs" ON sk_email_logs FOR SELECT
  USING (EXISTS (SELECT 1 FROM sk_users WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "SK Service full webhook_failures" ON sk_webhook_failures FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "SK Admin read webhook_failures" ON sk_webhook_failures FOR SELECT
  USING (EXISTS (SELECT 1 FROM sk_users WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "SK Service full processed_events" ON sk_processed_events FOR ALL USING (auth.role() = 'service_role');

-- ── Indexes ──
CREATE INDEX IF NOT EXISTS idx_sk_email_logs_recipient ON sk_email_logs(recipient, created_at);
CREATE INDEX IF NOT EXISTS idx_sk_webhook_failures_event ON sk_webhook_failures(event_id);
CREATE INDEX IF NOT EXISTS idx_sk_processed_events_id ON sk_processed_events(event_id);
CREATE INDEX IF NOT EXISTS idx_sk_orgs_payment_status ON sk_organizations(payment_status);

NOTIFY pgrst, 'reload schema';
