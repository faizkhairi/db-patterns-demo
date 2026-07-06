import { Module } from '@nestjs/common';
import { ConnectionPoolController } from './connection-pool.controller';
import { ConnectionPoolService } from './connection-pool.service';

@Module({ controllers: [ConnectionPoolController], providers: [ConnectionPoolService] })
export class ConnectionPoolModule {}
