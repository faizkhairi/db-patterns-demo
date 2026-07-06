import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const ALLOWED_STATEMENTS = /^\s*(SELECT|WITH)\s/i;

@Injectable()
export class QueryPlanService {
  constructor(private prisma: PrismaService) {}

  async analyze(sql: string) {
    if (!ALLOWED_STATEMENTS.test(sql)) {
      throw new BadRequestException('Only SELECT and WITH queries are allowed for EXPLAIN ANALYZE');
    }
    const plan = await this.prisma.$queryRawUnsafe<any[]>(
      `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`,
    );
    return { plan: plan[0]['QUERY PLAN'], sql };
  }
}
