import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ExplainRow } from '../common/explain.types';

@Injectable()
export class IndexingService {
  constructor(private prisma: PrismaService) {}

  async slowQuery(category: string) {
    return {
      ...(await this.explain(category, false)),
      note: 'Index and bitmap scans are disabled for this transaction, so Postgres reads the whole table',
    };
  }

  async fastQuery(category: string) {
    return {
      ...(await this.explain(category, true)),
      note: 'Planner is free to use @@index([category]) from schema.prisma',
    };
  }

  private async explain(category: string, allowIndex: boolean) {
    const start = Date.now();
    const result = await this.prisma.$transaction(async (tx) => {
      // Parallel plans are off for both endpoints, so the two plans stay comparable.
      await tx.$executeRawUnsafe('SET LOCAL max_parallel_workers_per_gather = 0');
      if (!allowIndex) {
        await tx.$executeRawUnsafe('SET LOCAL enable_indexscan = off');
        await tx.$executeRawUnsafe('SET LOCAL enable_indexonlyscan = off');
        await tx.$executeRawUnsafe('SET LOCAL enable_bitmapscan = off');
      }
      return tx.$queryRawUnsafe<ExplainRow[]>(
        `EXPLAIN (ANALYZE, FORMAT JSON) SELECT * FROM products WHERE category = $1`,
        category,
      );
    });
    const duration = Date.now() - start;
    const plan = result[0]['QUERY PLAN'][0].Plan;
    return {
      planType: plan['Node Type'],
      rows: plan['Actual Rows'] ?? 0,
      // A sequential scan is the only plan for this query that skips the index.
      indexUsed: plan['Node Type'] !== 'Seq Scan',
      durationMs: duration,
      queryPlan: result,
    };
  }

  async getProductCount() {
    return { count: await this.prisma.product.count() };
  }
}
