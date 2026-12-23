import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ConnectionPoolService {
  constructor(private prisma: PrismaService) {}

  async getConnectionStats() {
    const stats = await this.prisma.$queryRaw<any[]>`
      SELECT
        count(*)::int AS total_connections,
        count(*) FILTER (WHERE state = 'active')::int AS active_connections,
        count(*) FILTER (WHERE state = 'idle')::int AS idle_connections,
        count(*) FILTER (WHERE wait_event_type = 'Lock')::int AS waiting_on_lock
      FROM pg_stat_activity
      WHERE datname = current_database()
    `;
    return {
      ...stats[0],
      note: 'The app connects directly to Postgres through Prisma\'s own pool. PgBouncer (port 5442) caps the Postgres connections of its clients at 10.',
    };
  }
}
