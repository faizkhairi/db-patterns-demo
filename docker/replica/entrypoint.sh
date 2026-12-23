#!/bin/sh
# Clones the primary on first start, then runs Postgres as a hot standby.
set -eu

if [ ! -s "$PGDATA/PG_VERSION" ]; then
  until pg_isready -h postgres-primary -U replicator -q; do
    echo "waiting for the primary"
    sleep 1
  done

  # Copy into a temporary directory first, so an interrupted copy is never
  # mistaken for a finished data directory.
  tmp="$PGDATA.tmp"
  rm -rf "$tmp"
  mkdir -p "$tmp"
  chown postgres:postgres "$tmp"
  chmod 0700 "$tmp"
  PGPASSWORD="$REPLICATION_PASSWORD" gosu postgres pg_basebackup \
    -h postgres-primary -U replicator -D "$tmp" -R -X stream -S replica_slot
  rm -rf "$PGDATA"
  mv "$tmp" "$PGDATA"
fi

exec docker-entrypoint.sh postgres
