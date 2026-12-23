# DB Patterns Demo

[![CI](https://github.com/faizkhairi/db-patterns-demo/actions/workflows/ci.yml/badge.svg)](https://github.com/faizkhairi/db-patterns-demo/actions/workflows/ci.yml)

A NestJS + Prisma + PostgreSQL project demonstrating core database engineering patterns with working, runnable endpoints. Each pattern has a "before" and "after" so the effect is directly observable in the response.

Built by [Faiz Khairi](https://github.com/faizkhairi) as a companion to [microservices-demo](https://github.com/faizkhairi/microservices-demo), focused specifically on database engineering depth: indexing, N+1 queries, transactions, connection pooling, query plans, backups, and read replicas.

---

## Patterns Demonstrated

| Pattern | Endpoint | What It Shows |
|---------|----------|----------------|
| **Indexing** | `GET /indexing/slow` vs `GET /indexing/fast` | `EXPLAIN ANALYZE` output before/after `@@index([category])` |
| **N+1 Query Problem** | `GET /n-plus-one/bad` vs `GET /n-plus-one/fixed` | Query count: 1001 (naive loop) vs 2 (Prisma `include`) |
| **Transactions & Atomicity** | `POST /transactions/transfer` | `prisma.$transaction`: balance transfer either fully commits or fully rolls back |
| **Connection Pooling** | `GET /connection-pool/stats` | Live `pg_stat_activity` connection counts, with/without PgBouncer |
| **Query Execution Plans** | `GET /query-plan/analyze?sql=...` | Wraps arbitrary read-only queries in `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` |
| **Backup & Restore** | `scripts/backup.sh`, `scripts/restore.sh`, `scripts/verify-backup.sh` | `pg_dump`/`pg_restore` with a restore-to-temp-db integrity check |
| **Read Replicas** | `GET /read-replica/products` vs `POST /read-replica/products` | Reads routed to a streaming replica; writes always go to primary |

---

## Quick Start

### Prerequisites
- [Docker](https://www.docker.com/get-started) 20.10+
- [Node.js](https://nodejs.org/) 20+

### Run the Stack

```bash
git clone https://github.com/faizkhairi/db-patterns-demo.git
cd db-patterns-demo

cp .env.example .env

# Starts primary Postgres, replica Postgres, and PgBouncer
docker compose up -d

npm install
npx prisma generate
npx prisma migrate dev --name init

# Seed 100k products, 1k authors with 10 posts each, and 2 demo accounts
npm run seed

npm run dev
# API available at http://localhost:3001
```

---

## Pattern Details

### Indexing (`P2-A`)

`Product` has 100,000 seeded rows across 8 categories. `/indexing/slow` and `/indexing/fast` run the identical query (`SELECT * FROM products WHERE category = $1`), but the schema's `@@index([category])` means the planner picks an Index Scan once the index exists. Compare the `durationMs` and the `Plan` node type (`Seq Scan` vs `Index Scan` / `Bitmap Heap Scan`) in the JSON response.

### N+1 Query Problem (`P2-B`)

`/n-plus-one/bad` fetches N authors, then loops and issues a separate `findMany` for each author's posts: 1 + N queries. `/n-plus-one/fixed` uses Prisma's `include: { posts: true }`, which batches into a single `IN (...)` query. The response's `queryCount` field makes the difference explicit instead of requiring a query-log diff.

### Transactions & Atomicity (`P2-C`)

`POST /transactions/transfer` moves a balance between two `Account` rows inside `prisma.$transaction`. If the debit succeeds but the credit would fail (or vice versa), the whole transaction rolls back, leaving no partial state. Seed demo accounts first via `POST /transactions/seed`.

### Connection Pooling (`P2-D`)

`docker-compose.yml` runs Postgres directly on port 5440 and through PgBouncer (transaction pooling mode, pool size 10) on port 5442. `GET /connection-pool/stats` queries `pg_stat_activity` to show live connection counts. Point load at 5440 directly and connections scale 1:1 with concurrent requests; point the same load at 5442 and Postgres-side connections stay capped near the pool size.

### Query Execution Plans (`P2-E`)

`GET /query-plan/analyze?sql=SELECT...` wraps a caller-supplied read-only query in `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`. `EXPLAIN ANALYZE` executes the statement it wraps, so a `SELECT`/`WITH` prefix check alone is not enough (a data-modifying CTE would still slip through). The query is only accepted if it contains no `;` and starts with `SELECT`/`WITH`, and it then runs inside a Prisma interactive transaction that is set `READ ONLY` with a 5s `statement_timeout` before the `EXPLAIN` runs, so any write attempt is rejected by Postgres itself and long-running queries (e.g. `pg_sleep`) are killed.

### Backup & Restore (`P2-F`)

`scripts/backup.sh` runs `pg_dump -F c` (custom format, compressed) to `backups/`. `scripts/restore.sh` replays a dump back into the primary. `scripts/verify-backup.sh` restores the dump into a disposable temp database, counts rows across the seeded tables, and drops the temp database, proving the backup is actually restorable, not just that the file exists.

### Read Replicas (`P2-G`)

`docker-compose.yml` provisions a second Postgres container (`postgres-replica`) alongside the primary. `ReadReplicaService` holds a second `PrismaClient` pointed at `REPLICA_DATABASE_URL` for reads, while the injected `PrismaService` (pointed at the primary) handles writes. This mirrors the real-world pattern of routing read-heavy traffic to a replica while keeping writes strongly consistent on the primary. In production, this would be Prisma's `readReplicas` extension or a proxy like PgBouncer/pgpool with read/write splitting.

---

## Tech Stack

- **NestJS**: modular structure, one module per pattern
- **Prisma ORM**: schema in `prisma/schema.prisma`, raw `$queryRaw`/`$queryRawUnsafe` where the pattern requires seeing the actual SQL plan
- **PostgreSQL 16**: primary + streaming replica
- **PgBouncer**: connection pooling in transaction mode
- **Docker Compose**: one-command local environment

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
