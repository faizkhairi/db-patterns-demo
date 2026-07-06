import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { IndexingModule } from './indexing/indexing.module';
import { NPlusOneModule } from './n-plus-one/n-plus-one.module';
import { TransactionsModule } from './transactions/transactions.module';
import { ConnectionPoolModule } from './connection-pool/connection-pool.module';
import { QueryPlanModule } from './query-plan/query-plan.module';
import { ReadReplicaModule } from './read-replica/read-replica.module';

@Module({
  imports: [
    PrismaModule,
    IndexingModule,
    NPlusOneModule,
    TransactionsModule,
    ConnectionPoolModule,
    QueryPlanModule,
    ReadReplicaModule,
  ],
})
export class AppModule {}
