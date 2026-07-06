import { Module } from '@nestjs/common';
import { ReadReplicaController } from './read-replica.controller';
import { ReadReplicaService } from './read-replica.service';

@Module({ controllers: [ReadReplicaController], providers: [ReadReplicaService] })
export class ReadReplicaModule {}
