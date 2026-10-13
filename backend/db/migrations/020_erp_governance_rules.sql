-- Migration 020: Add erp_governance_rules JSONB column to tenant_settings

ALTER TABLE tenant_settings 
ADD COLUMN IF NOT EXISTS erp_governance_rules JSONB DEFAULT '[]'::jsonb;
