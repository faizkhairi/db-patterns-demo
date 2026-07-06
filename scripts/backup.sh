#!/bin/bash
set -e
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="./backups"
mkdir -p "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/db_patterns_$TIMESTAMP.dump"

echo "Creating backup: $BACKUP_FILE"
PGPASSWORD=postgres pg_dump \
  -h localhost \
  -p 5440 \
  -U postgres \
  -d db_patterns \
  -F c \
  -f "$BACKUP_FILE"

echo "Backup complete: $BACKUP_FILE ($(du -sh "$BACKUP_FILE" | cut -f1))"
