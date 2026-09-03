-- =============================================================================
-- Migration 014: Enterprise Scale, Business Intelligence & Analytics Optimization
-- =============================================================================

-- 1. Optimized Analytics & Aggregations
CREATE INDEX IF NOT EXISTS idx_circ_analytics_tenant_date
ON circulation_records (tenant_id, issued_at DESC, returned_at);

CREATE INDEX IF NOT EXISTS idx_circ_overdue_batch
ON circulation_records (tenant_id, due_date)
WHERE status = 'issued';

-- 2. Multi-Branch Scalability
CREATE INDEX IF NOT EXISTS idx_circ_branch_status
ON circulation_records (branch_id, status);

CREATE INDEX IF NOT EXISTS idx_book_copies_branch_status
ON book_copies (branch_id, status);

-- 3. Business Intelligence & Financial Metrics
CREATE INDEX IF NOT EXISTS idx_payments_mrr_calc
ON payments (tenant_id, status, created_at)
WHERE status = 'SUCCESS';

CREATE INDEX IF NOT EXISTS idx_subscriptions_active_tenants
ON subscriptions (status, end_date);

-- 4. Communication Dead-Letter & Deduplication Telemetry
CREATE INDEX IF NOT EXISTS idx_comm_logs_status_channel
ON communication_logs (tenant_id, status, channel, created_at DESC);
