#!/bin/bash
set -e
BACKUP_FILE=$1
if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: ./verify-backup.sh <backup-file>"
  exit 1
fi

TEMP_DB="db_patterns_verify_$$"
echo "Creating temp database: $TEMP_DB"
PGPASSWORD=postgres psql -h localhost -p 5440 -U postgres -c "CREATE DATABASE $TEMP_DB;"

echo "Restoring backup to temp database..."
PGPASSWORD=postgres pg_restore -h localhost -p 5440 -U postgres -d "$TEMP_DB" "$BACKUP_FILE"

echo "Verifying row counts..."
PGPASSWORD=postgres psql -h localhost -p 5440 -U postgres -d "$TEMP_DB" -c "
  SELECT 'products' as table_name, COUNT(*) as row_count FROM products
  UNION ALL
  SELECT 'authors', COUNT(*) FROM authors
  UNION ALL
  SELECT 'posts', COUNT(*) FROM posts
  UNION ALL
  SELECT 'accounts', COUNT(*) FROM accounts;
"

echo "Cleaning up temp database..."
PGPASSWORD=postgres psql -h localhost -p 5440 -U postgres -c "DROP DATABASE $TEMP_DB;"
echo "Backup verified successfully"
