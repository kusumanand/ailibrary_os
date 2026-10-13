-- Migration 019: Clean duplicate membership plans and holidays, and add UNIQUE constraint on membership_plans(tenant_id, name)

DO $$
DECLARE
    r RECORD;
    canonical_id UUID;
    duplicate_ids UUID[];
BEGIN
    -- 1. Deduplicate membership plans per tenant
    FOR r IN (
        SELECT tenant_id, name, array_agg(id ORDER BY created_at ASC) AS ids
        FROM membership_plans
        GROUP BY tenant_id, name
        HAVING count(*) > 1
    ) LOOP
        canonical_id := r.ids[1];
        duplicate_ids := r.ids[2:array_length(r.ids, 1)];

        -- Reassign foreign keys
        UPDATE users SET membership_plan_id = canonical_id WHERE membership_plan_id = ANY(duplicate_ids);
        
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payments') THEN
            UPDATE payments SET plan_id = canonical_id WHERE plan_id = ANY(duplicate_ids);
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions') THEN
            UPDATE subscriptions SET plan_id = canonical_id WHERE plan_id = ANY(duplicate_ids);
        END IF;

        -- Remove duplicate plans
        DELETE FROM membership_plans WHERE id = ANY(duplicate_ids);
    END LOOP;

    -- 2. Add UNIQUE constraint to prevent future duplicate membership plans
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'membership_plans_tenant_name_uniq'
    ) THEN
        ALTER TABLE membership_plans ADD CONSTRAINT membership_plans_tenant_name_uniq UNIQUE (tenant_id, name);
    END IF;
END $$;
