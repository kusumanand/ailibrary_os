-- Migration: 010_paid_registration_and_payments.sql
-- Implements Payments, Subscriptions, Webhook Idempotency Events, and Account Status

-- 1. Add account_status to users table if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'account_status'
    ) THEN
        ALTER TABLE users ADD COLUMN account_status VARCHAR(50) DEFAULT 'ACTIVE';
    END IF;
END $$;

-- 2. Enhance membership_plans table with description, currency, interval, features, is_active
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'membership_plans' AND column_name = 'description') THEN
        ALTER TABLE membership_plans ADD COLUMN description TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'membership_plans' AND column_name = 'billing_interval') THEN
        ALTER TABLE membership_plans ADD COLUMN billing_interval VARCHAR(50) DEFAULT 'monthly';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'membership_plans' AND column_name = 'currency') THEN
        ALTER TABLE membership_plans ADD COLUMN currency VARCHAR(10) DEFAULT 'INR';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'membership_plans' AND column_name = 'features') THEN
        ALTER TABLE membership_plans ADD COLUMN features JSONB DEFAULT '[]'::jsonb;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'membership_plans' AND column_name = 'is_active') THEN
        ALTER TABLE membership_plans ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;
END $$;

-- 3. Create payments table
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES membership_plans(id) ON DELETE SET NULL,
    gateway VARCHAR(50) NOT NULL DEFAULT 'razorpay',
    gateway_order_id VARCHAR(255) UNIQUE,
    gateway_payment_id VARCHAR(255) UNIQUE,
    gateway_signature VARCHAR(255),
    amount NUMERIC(10, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING_PAYMENT',
    failure_reason TEXT,
    receipt_number VARCHAR(100) UNIQUE,
    invoice_data JSONB,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_tenant_id ON payments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_payments_gateway_order_id ON payments(gateway_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- 4. Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES membership_plans(id) ON DELETE RESTRICT,
    payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    start_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_active_user_subscription UNIQUE (user_id, plan_id, status)
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant_id ON subscriptions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);

-- 5. Create payment_events table for webhook idempotency
CREATE TABLE IF NOT EXISTS payment_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway VARCHAR(50) NOT NULL,
    event_id VARCHAR(255) UNIQUE NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    payload_hash VARCHAR(255),
    processed BOOLEAN DEFAULT false,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payment_events_event_id ON payment_events(event_id);

-- 6. Ensure default membership plans exist for all active tenants
DO $$
DECLARE
    t_rec RECORD;
BEGIN
    FOR t_rec IN SELECT id FROM tenants WHERE is_active = true LOOP
        -- Check if plans exist for this tenant
        IF NOT EXISTS (SELECT 1 FROM membership_plans WHERE tenant_id = t_rec.id) THEN
            INSERT INTO membership_plans (tenant_id, name, description, max_books_allowed, max_borrow_days, fine_per_day, monthly_fee, billing_interval, currency, features, is_active)
            VALUES 
            (t_rec.id, 'Standard Reader Plan', 'Essential reading plan for individual book lovers and students.', 3, 14, 2.00, 199.00, 'monthly', 'INR', '["Borrow up to 3 books simultaneously", "14 days loan period", "Access to standard digital library", "Free Wi-Fi & Reading Room access"]'::jsonb, true),
            (t_rec.id, 'Premium Scholar Plan', 'Full-access research & scholar plan with extended loan periods and DRM ebooks.', 8, 30, 1.00, 499.00, 'monthly', 'INR', '["Borrow up to 8 books simultaneously", "30 days loan period", "Full AI Research Assistant & Citations", "Unlimited DRM Digital Books", "Priority hold reservations"]'::jsonb, true),
            (t_rec.id, 'Annual Gold Fellowship', 'Comprehensive yearly membership with zero fines and VIP study cubicle access.', 15, 60, 0.00, 3999.00, 'yearly', 'INR', '["Borrow up to 15 books simultaneously", "60 days loan period", "Zero overdue fine guarantee", "Dedicated study desk reservation", "Full Digital & Physical Library access"]'::jsonb, true);
        END IF;
    END LOOP;
END $$;
