# LIBRARICORE BACKUP AND DISASTER RECOVERY POLICY

## 1. Overview and RPO / RTO Targets
- **Recovery Point Objective (RPO):** < 5 minutes for transaction logs, < 24 hours for cold backups.
- **Recovery Time Objective (RTO):** < 30 minutes for automated failover, < 2 hours for full restoration.

---

## 2. PostgreSQL Logical Backups

### Automated Daily Snapshots
Logical dumps are generated daily using `pg_dump` with gzip compression and stored in an encrypted offsite S3/GCS bucket:

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/libraricore"
mkdir -p "$BACKUP_DIR"

pg_dump "$DATABASE_URL" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="$BACKUP_DIR/ai_library_os_$DATE.dump"

# Encrypt and upload to offsite archive
gpg --symmetric --cipher-algo AES256 "$BACKUP_DIR/ai_library_os_$DATE.dump"
aws s3 cp "$BACKUP_DIR/ai_library_os_$DATE.dump.gpg" s3://libraricore-backups/daily/
```

### Retention Schedule
- Daily backups retained for 30 days.
- Weekly backups retained for 12 weeks.
- Monthly backups retained for 1 year.

---

## 3. Point-In-Time Recovery (PITR)

### Continuous WAL Archiving
To guarantee minimal RPO, write-ahead logging (WAL) is enabled in `postgresql.conf`:

```conf
wal_level = replica
archive_mode = on
archive_command = 'pgbackrest --stanza=libraricore archive-push %p'
max_wal_senders = 5
```

### Point-In-Time Recovery Execution Procedure
In the event of accidental data corruption or catastrophic failure:

1. Stop application server processes:
   ```bash
   pm2 stop libraricore-backend
   ```
2. Prepare base backup and restore command:
   ```bash
   pgbackrest --stanza=libraricore --type=time "--target=2026-10-13 10:00:00" restore
   ```
3. PostgreSQL automatically starts recovery up to the target timestamp using archived WAL segments.
4. Verify data integrity and promote database:
   ```sql
   SELECT pg_wal_replay_resume();
   ```
5. Restart application traffic and run readiness tests.
