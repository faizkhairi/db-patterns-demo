import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ExplainRow } from '../common/explain.types';

const ALLOWED_STATEMENTS = /^\s*(SELECT|WITH)\s/i;

// EXPLAIN ANALYZE executes the statement it wraps. A data-modifying CTE
// (e.g. `WITH d AS (DELETE FROM products RETURNING 1) SELECT 1`) still
// starts with SELECT/WITH and would otherwise slip past the regex above
// and mutate data, or run pg_sleep(...) as a DoS. To keep this endpoint
// safe for caller-supplied SQL, the query additionally runs inside a
// READ ONLY, statement_timeout-bounded transaction so any write attempt
// is rejected by Postgres itself and long-running queries are killed.
const STATEMENT_TIMEOUT = '5s';

@Injectable()
export class QueryPlanService {
  constructor(private prisma: PrismaService) {}

  async analyze(sql: string) {
    if (sql.includes(';')) {
      throw new BadRequestException('Semicolons are not allowed in the query');
    }
    if (!ALLOWED_STATEMENTS.test(sql)) {
      throw new BadRequestException('Only SELECT and WITH queries are allowed for EXPLAIN ANALYZE');
    }

    const plan = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
      await tx.$executeRawUnsafe(`SET LOCAL statement_timeout = '${STATEMENT_TIMEOUT}'`);
      return tx.$queryRawUnsafe<ExplainRow[]>(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`);
    });

    return { plan: plan[0]['QUERY PLAN'], sql };
  }
}
