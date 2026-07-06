import { Module } from '@nestjs/common';
import { QueryPlanController } from './query-plan.controller';
import { QueryPlanService } from './query-plan.service';

@Module({ controllers: [QueryPlanController], providers: [QueryPlanService] })
export class QueryPlanModule {}
