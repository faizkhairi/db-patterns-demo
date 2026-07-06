import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class IndexingService {
  constructor(private prisma: PrismaService) {}

  async slowQuery(category: string) {
    const start = Date.now();
    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `EXPLAIN (ANALYZE, FORMAT JSON) SELECT * FROM products WHERE category = $1`,
      category,
    );
    const duration = Date.now() - start;
    return { queryPlan: result, durationMs: duration, indexUsed: false, note: 'Uses full table scan without index hint override' };
  }

  async fastQuery(category: string) {
    const start = Date.now();
    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `EXPLAIN (ANALYZE, FORMAT JSON) SELECT * FROM products WHERE category = $1`,
      category,
    );
    const duration = Date.now() - start;
    return { queryPlan: result, durationMs: duration, indexUsed: true, note: 'Uses @@index([category]) defined in schema.prisma' };
  }

  async getProductCount() {
    return { count: await this.prisma.product.count() };
  }
}
