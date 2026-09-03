# AI Library OS — Backup & Disaster Recovery Guide

## 1. PostgreSQL Logical Backups
- Perform daily automated logical backups using `pg_dump`:
  ```bash
  pg_dump -U lib_admin -d ai_library_os -F c -b -v -f /backups/ai_library_os_$(date +%Y%m%d).dump
  ```
- Store encrypted backups in off-site S3-compatible cloud storage with a 30-day lifecycle retention policy.
- Test backup restoration regularly on a staging replica.

## 2. Point-In-Time Recovery (PITR)
- Enable continuous archiving and Write-Ahead Logging (WAL) in PostgreSQL configuration (`wal_level = replica`, `archive_mode = on`).
- When performing Point-In-Time Recovery, restore the baseline base backup and apply WAL segments up to the desired recovery target timestamp (`recovery_target_time`).
- Verify database foreign key constraints and sequence values upon restoration.
