-- ═══════════════════════════════════════════════════════════
-- ShipKit — Supabase Schema (sk_ prefixed)
-- Run this in your Supabase SQL Editor
-- ═══════════════════════════════════════════════════════════

-- Drop existing tables if rebuilding
DROP TABLE IF EXISTS sk_admin_actions CASCADE;
DROP TABLE IF EXISTS sk_usage_log CASCADE;
DROP TABLE IF EXISTS sk_api_keys CASCADE;
DROP TABLE IF EXISTS sk_invitations CASCADE;
DROP TABLE IF EXISTS sk_organization_members CASCADE;
DROP TABLE IF EXISTS sk_organizations CASCADE;
DROP TABLE IF EXISTS sk_users CASCADE;

-- ── Users (extends Supabase Auth) ──
CREATE TABLE sk_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  is_admin BOOLEAN DEFAULT false,
  last_active TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── Organizations ──
CREATE TABLE sk_organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  owner_id UUID REFERENCES sk_users(id) ON DELETE SET NULL,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'unlimited')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  tokens_used INTEGER DEFAULT 0,
  token_limit INTEGER DEFAULT 10000,
  period_start TIMESTAMPTZ DEFAULT now(),
  period_end TIMESTAMPTZ DEFAULT (now() + interval '30 days'),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── Organization Members ──
CREATE TABLE sk_organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES sk_organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES sk_users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  invited_at TIMESTAMPTZ DEFAULT now(),
  accepted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(org_id, user_id)
);

-- ── Invitations ──
CREATE TABLE sk_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES sk_organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  invited_by UUID REFERENCES sk_users(id),
  expires_at TIMESTAMPTZ DEFAULT (now() + interval '7 days'),
  accepted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── Usage Log ──
CREATE TABLE sk_usage_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES sk_organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES sk_users(id) ON DELETE CASCADE,
  tokens INTEGER NOT NULL,
  action TEXT DEFAULT 'chat',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── API Keys ──
CREATE TABLE sk_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES sk_organizations(id) ON DELETE CASCADE,
  created_by UUID REFERENCES sk_users(id),
  key_hash TEXT NOT NULL,
  name TEXT DEFAULT 'Default',
  last_used TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── Admin Actions Log ──
CREATE TABLE sk_admin_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES sk_users(id),
  action_type TEXT NOT NULL,
  target_user_id UUID,
  target_org_id UUID,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ═══════════════════════════════════════════════════════════
-- FUNCTIONS
-- ═══════════════════════════════════════════════════════════

-- Atomic org-level usage increment
CREATE OR REPLACE FUNCTION sk_increment_org_usage(p_org_id UUID, p_user_id UUID, p_tokens INTEGER)
RETURNS void AS $$
BEGIN
  UPDATE sk_organizations
  SET tokens_used = tokens_used + p_tokens
  WHERE id = p_org_id;

  INSERT INTO sk_usage_log (org_id, user_id, tokens)
  VALUES (p_org_id, p_user_id, p_tokens);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check org usage limit
CREATE OR REPLACE FUNCTION sk_check_org_usage(p_org_id UUID)
RETURNS TABLE(tokens_used INTEGER, token_limit INTEGER, remaining INTEGER) AS $$
BEGIN
  RETURN QUERY
  SELECT o.tokens_used, o.token_limit, (o.token_limit - o.tokens_used) AS remaining
  FROM sk_organizations o
  WHERE o.id = p_org_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get per-member usage breakdown for an org
CREATE OR REPLACE FUNCTION sk_get_member_usage(p_org_id UUID)
RETURNS TABLE(user_id UUID, email TEXT, tokens_total BIGINT) AS $$
BEGIN
  RETURN QUERY
  SELECT ul.user_id, u.email, SUM(ul.tokens)::BIGINT AS tokens_total
  FROM sk_usage_log ul
  JOIN sk_users u ON u.id = ul.user_id
  WHERE ul.org_id = p_org_id
    AND ul.created_at >= (SELECT period_start FROM sk_organizations WHERE id = p_org_id)
  GROUP BY ul.user_id, u.email
  ORDER BY tokens_total DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Auto-create user row + personal org on signup
CREATE OR REPLACE FUNCTION sk_handle_new_user()
RETURNS trigger AS $$
DECLARE
  new_org_id UUID;
  user_slug TEXT;
BEGIN
  -- Create user record
  INSERT INTO public.sk_users (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );

  -- Create personal organization
  user_slug := lower(regexp_replace(split_part(NEW.email, '@', 1), '[^a-z0-9]', '-', 'g'));
  user_slug := user_slug || '-' || substr(NEW.id::text, 1, 6);

  INSERT INTO public.sk_organizations (name, slug, owner_id)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)) || '''s Workspace',
    user_slug,
    NEW.id
  )
  RETURNING id INTO new_org_id;

  -- Add user as owner of their personal org
  INSERT INTO public.sk_organization_members (org_id, user_id, role)
  VALUES (new_org_id, NEW.id, 'owner');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sk_handle_new_user();

-- ═══════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════════════════

ALTER TABLE sk_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sk_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE sk_organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE sk_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE sk_usage_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE sk_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE sk_admin_actions ENABLE ROW LEVEL SECURITY;

-- Users: read own, service role full
CREATE POLICY "SK Users read own" ON sk_users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "SK Users update own" ON sk_users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "SK Service full users" ON sk_users FOR ALL USING (auth.role() = 'service_role');

-- Organizations: read if member
CREATE POLICY "SK Org members read" ON sk_organizations FOR SELECT
  USING (id IN (SELECT org_id FROM sk_organization_members WHERE user_id = auth.uid()));
CREATE POLICY "SK Org owners update" ON sk_organizations FOR UPDATE
  USING (owner_id = auth.uid());
CREATE POLICY "SK Service full orgs" ON sk_organizations FOR ALL USING (auth.role() = 'service_role');

-- Organization Members: read if in same org, owners manage
CREATE POLICY "SK Members read own org" ON sk_organization_members FOR SELECT
  USING (org_id IN (SELECT org_id FROM sk_organization_members WHERE user_id = auth.uid()));
CREATE POLICY "SK Owners manage members" ON sk_organization_members FOR ALL
  USING (org_id IN (SELECT org_id FROM sk_organization_members WHERE user_id = auth.uid() AND role = 'owner'));
CREATE POLICY "SK Service full members" ON sk_organization_members FOR ALL USING (auth.role() = 'service_role');

-- Invitations: org owners manage
CREATE POLICY "SK Owners manage invitations" ON sk_invitations FOR ALL
  USING (org_id IN (SELECT org_id FROM sk_organization_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin')));
CREATE POLICY "SK Anyone read own invitation" ON sk_invitations FOR SELECT USING (true);
CREATE POLICY "SK Service full invitations" ON sk_invitations FOR ALL USING (auth.role() = 'service_role');

-- Usage Log: org members read, service role insert
CREATE POLICY "SK Members read usage" ON sk_usage_log FOR SELECT
  USING (org_id IN (SELECT org_id FROM sk_organization_members WHERE user_id = auth.uid()));
CREATE POLICY "SK Service insert usage" ON sk_usage_log FOR INSERT WITH CHECK (true);
CREATE POLICY "SK Service full usage" ON sk_usage_log FOR ALL USING (auth.role() = 'service_role');

-- API Keys: org members manage
CREATE POLICY "SK Members manage keys" ON sk_api_keys FOR ALL
  USING (org_id IN (SELECT org_id FROM sk_organization_members WHERE user_id = auth.uid()));

-- Admin Actions: only admins read, service role write
CREATE POLICY "SK Admins read actions" ON sk_admin_actions FOR SELECT
  USING (EXISTS (SELECT 1 FROM sk_users WHERE id = auth.uid() AND is_admin = true));
CREATE POLICY "SK Service write actions" ON sk_admin_actions FOR INSERT WITH CHECK (true);
CREATE POLICY "SK Service full actions" ON sk_admin_actions FOR ALL USING (auth.role() = 'service_role');

-- ═══════════════════════════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════════════════════════

CREATE INDEX idx_sk_org_members_user ON sk_organization_members(user_id);
CREATE INDEX idx_sk_org_members_org ON sk_organization_members(org_id);
CREATE INDEX idx_sk_usage_log_org ON sk_usage_log(org_id, created_at);
CREATE INDEX idx_sk_usage_log_user ON sk_usage_log(user_id, created_at);
CREATE INDEX idx_sk_invitations_token ON sk_invitations(token);
CREATE INDEX idx_sk_invitations_email ON sk_invitations(email);
CREATE INDEX idx_sk_admin_actions_admin ON sk_admin_actions(admin_id, created_at);

NOTIFY pgrst, 'reload schema';
