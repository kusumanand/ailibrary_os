-- Phase 1 Migration: Authentication, Multi-Tenancy & Demo Accounts
--
-- 1. Make users.tenant_id nullable so a SUPER_ADMIN can exist at the platform
--    level without belonging to any tenant (tenant = NULL / platform).
-- 2. Add a refresh_tokens table so refresh tokens can be tracked, rotated and
--    revoked on logout (proper refresh-token flow instead of stateless-only).

-- 1. Allow platform-level SUPER_ADMIN users (no tenant)
ALTER TABLE users ALTER COLUMN tenant_id DROP NOT NULL;

-- 2. Refresh token store for the refresh-token rotation / revocation flow
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    replaced_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_refresh_token_hash UNIQUE (token_hash)
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON refresh_tokens(expires_at);