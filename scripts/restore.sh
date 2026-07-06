#!/bin/bash
set -e
BACKUP_FILE=$1
if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: ./restore.sh <backup-file>"
  exit 1
fi

echo "Restoring from: $BACKUP_FILE"
PGPASSWORD=postgres pg_restore \
  -h localhost \
  -p 5440 \
  -U postgres \
  -d db_patterns \
  -c \
  "$BACKUP_FILE"

echo "Restore complete"
