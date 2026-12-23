# DB Patterns Demo

[![CI](https://github.com/faizkhairi/db-patterns-demo/actions/workflows/ci.yml/badge.svg)](https://github.com/faizkhairi/db-patterns-demo/actions/workflows/ci.yml)

A NestJS + Prisma + PostgreSQL project demonstrating core database engineering patterns with working, runnable endpoints. The indexing and N+1 patterns have a "before" and an "after" endpoint, so the effect is observable in the response.

Built by [Faiz Khairi](https://github.com/faizkhairi) as a companion to [microservices-demo](https://github.com/faizkhairi/microservices-demo), focused specifically on database engineering depth: indexing, N+1 queries, transactions, connection pooling, query plans, backups, and read replicas.

---

## Patterns Demonstrated

| Pattern | Endpoint | What It Shows |
|---------|----------|----------------|
| **Indexing** | `GET /indexing/slow` vs `GET /indexing/fast` | The same query under `EXPLAIN ANALYZE` without and with `@@index([category])`: `Seq Scan` vs `Bitmap Heap Scan` |
| **N+1 Query Problem** | `GET /n-plus-one/bad` vs `GET /n-plus-one/fixed` | Query count: 11 (naive loop) vs 2 (Prisma `include`) at the default `limit=10`; 1001 vs 2 at `limit=1000` |
| **Transactions & Atomicity** | `POST /transactions/transfer` | `prisma.$transaction`: balance transfer either fully commits or fully rolls back |
| **Connection Pooling** | `GET /connection-pool/stats` | Live `pg_stat_activity` connection counts for the database |
| **Query Execution Plans** | `GET /query-plan/analyze?sql=...` | Wraps arbitrary read-only queries in `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` |
| **Backup & Restore** | `scripts/backup.sh`, `scripts/restore.sh`, `scripts/verify-backup.sh` | `pg_dump`/`pg_restore` with a restore-to-temp-db integrity check |
| **Read Replicas** | `GET /read-replica/products` vs `POST /read-replica/products` | Reads routed to a streaming replica; writes always go to primary |

---

## Quick Start

### Prerequisites
- [Docker](https://www.docker.com/get-started) with Docker Compose v2
- [Node.js](https://nodejs.org/) 24 (only needed to seed data or to run the app outside Docker)
- PostgreSQL 16 client tools (`psql`, `pg_dump`, `pg_restore`), only for the backup scripts

### Run the Stack

```bash
git clone https://github.com/faizkhairi/db-patterns-demo.git
cd db-patterns-demo

# Builds the app, then starts the primary, the streaming replica, PgBouncer,
# a one-off migration job and the API on http://localhost:3001
docker compose up -d

# Seed 100k products, 1k authors with 10 posts each, and 2 demo accounts.
# Run once: a second run adds another 100k products, then exits non-zero on the unique author emails.
cp .env.example .env
npm ci
npx prisma generate
npm run seed
```

To run the API from source instead of in Docker (`npm run dev` reloads on change; `npm run build && npm run start:prod` runs the compiled app):

```bash
docker compose stop app
npm run dev
```

The replication role and slot are created only when the primary initialises an empty data volume. If you have volumes from an earlier version of this repo, remove them first with `docker compose down -v` (this deletes the demo data). The same command recovers a primary whose first start was interrupted: its data volume is no longer empty, so the setup script does not run again by itself.

All published ports are bound to `127.0.0.1`. The passwords in `docker-compose.yml` are demo values for local use only.

| Service | Host port |
|---------|-----------|
| API | 3001 |
| Primary Postgres | 5440 |
| Replica Postgres (read-only) | 5441 |
| PgBouncer | 5442 |

---

## Pattern Details

### Indexing (`P2-A`)

The seed writes 100,000 products across 8 categories, 12,500 per category. `/indexing/slow` and `/indexing/fast` run the identical query (`SELECT * FROM products WHERE category = $1`, default `category=Electronics`) under `EXPLAIN ANALYZE`, with parallel workers off. The index exists for both: `slow` disables index and bitmap scans inside its transaction, so Postgres reads the whole table (`planType: "Seq Scan"`), while `fast` lets the planner use `@@index([category])` (`planType: "Bitmap Heap Scan"`). Both report `rows: 12500`. `durationMs` depends on the machine and the cache, and the gap can be small when a query returns one row in eight.

### N+1 Query Problem (`P2-B`)

`/n-plus-one/bad` fetches N authors, then loops and issues a separate `findMany` for each author's posts: 1 + N queries. `/n-plus-one/fixed` uses Prisma's `include: { posts: true }`, which loads all their posts with one `IN (...)` query: 2 queries in total. `limit` defaults to 10 (11 vs 2 queries); the seed has 1,000 authors, so `?limit=1000` gives 1001 vs 2. The response reports this as `queryCount`, and CI checks it against the statements Postgres logs.

### Transactions & Atomicity (`P2-C`)

`POST /transactions/transfer` moves a balance between two `Account` rows inside `prisma.$transaction`. If the debit succeeds but the credit would fail (or vice versa), the whole transaction rolls back, leaving no partial state. Seed demo accounts first via `POST /transactions/seed`.

### Connection Pooling (`P2-D`)

`docker-compose.yml` publishes the primary directly on port 5440 and through PgBouncer (transaction pooling mode, pool size 10) on port 5442. `GET /connection-pool/stats` queries `pg_stat_activity` to show live connection counts. Put concurrent load on 5440 and each client holds its own Postgres connection; put the same load on 5442 and Postgres-side connections stay at or below the pool size. CI checks this with 30 `pgbench` clients.

The app itself connects directly to the primary, not through PgBouncer. To point Prisma at port 5442, add `?pgbouncer=true` to the connection URL.

### Query Execution Plans (`P2-E`)

`GET /query-plan/analyze?sql=SELECT...` wraps a caller-supplied read-only query in `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`. `EXPLAIN ANALYZE` executes the statement it wraps, so a `SELECT`/`WITH` prefix check alone is not enough (a data-modifying CTE would still slip through). The query is only accepted if it contains no `;` and starts with `SELECT`/`WITH`, and it then runs inside a Prisma interactive transaction that is set `READ ONLY` with a 5s `statement_timeout` before the `EXPLAIN` runs, so any write attempt is rejected by Postgres itself and long-running queries (e.g. `pg_sleep`) are killed.

### Backup & Restore (`P2-F`)

`scripts/backup.sh` runs `pg_dump -F c` (custom format, compressed) to `backups/`. `scripts/restore.sh` replays a dump back into the primary. `scripts/verify-backup.sh` restores the dump into a disposable temp database, counts rows across the seeded tables, and drops the temp database, proving the backup is actually restorable, not just that the file exists.

### Read Replicas (`P2-G`)

`postgres-replica` is a physical streaming replica of the primary, running as a hot standby:

- When the primary first initialises, `docker/primary/01-replication.sh` creates a `replicator` role, a replication slot and a `pg_hba.conf` entry limited to the server's own subnets (`samenet`).
- When the replica first starts, `docker/replica/entrypoint.sh` waits for the primary, copies it with `pg_basebackup -R -X stream` and starts Postgres in standby mode.
- The replica is healthy only while it is a standby that is streaming from the primary, so it turns unhealthy while the primary is down.
- The replica rejects writes. Replication is asynchronous, so a read can briefly lag behind a write.
- The slot keeps WAL for a stopped replica, up to 1 GB (`max_slot_wal_keep_size`). Past that the slot is invalidated; `docker compose down -v` rebuilds both databases.

`ReadReplicaService` holds a second `PrismaClient` pointed at `REPLICA_DATABASE_URL` for reads, while the injected `PrismaService` (pointed at the primary) handles writes. In a larger application this routing is usually done with Prisma's read replicas extension or a proxy with read/write splitting, such as pgpool.

To see the replication state:

```bash
docker compose exec postgres-primary psql -U postgres -c "SELECT usename, state, sync_state FROM pg_stat_replication;"
```

---

## Tech Stack

- **NestJS**: modular structure, one module per pattern
- **Prisma ORM**: schema in `prisma/schema.prisma`, raw `$queryRaw`/`$queryRawUnsafe` where the pattern requires seeing the actual SQL plan
- **PostgreSQL 16**: primary + streaming replica
- **PgBouncer**: connection pooling in transaction mode, on port 5442
- **Docker Compose**: the whole stack, including the app, with one command. CI starts it and checks replication, the read-only replica, the connection cap, the indexing plans and the N+1 query counts

---

## Why This Repo Exists

Database engineering depth doesn't show up in most CRUD portfolio projects. Indexing strategy, N+1 detection, transaction boundaries, and connection pool sizing usually only surface at production scale. This repo makes each of those concerns runnable and observable in isolation, without needing a production incident to demonstrate the difference.

---

## License

MIT License. See [LICENSE](./LICENSE) for details.

---

## Author

**Faiz Khairi**
- GitHub: [@faizkhairi](https://github.com/faizkhairi)
- Portfolio: [faizkhairi.github.io](https://faizkhairi.github.io)
