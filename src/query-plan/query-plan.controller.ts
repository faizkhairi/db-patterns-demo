import { Controller, Get, Query } from '@nestjs/common';
import { QueryPlanService } from './query-plan.service';

@Controller('query-plan')
export class QueryPlanController {
  constructor(private readonly queryPlanService: QueryPlanService) {}

  @Get('analyze')
  analyze(@Query('sql') sql: string = 'SELECT * FROM products LIMIT 10') {
    return this.queryPlanService.analyze(sql);
  }
}
