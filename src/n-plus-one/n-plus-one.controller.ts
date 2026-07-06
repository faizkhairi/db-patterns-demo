import { Controller, Get, Query } from '@nestjs/common';
import { NPlusOneService } from './n-plus-one.service';

@Controller('n-plus-one')
export class NPlusOneController {
  constructor(private readonly nPlusOneService: NPlusOneService) {}

  @Get('bad')
  badQuery(@Query('limit') limit: string = '10') {
    return this.nPlusOneService.badQuery(parseInt(limit));
  }

  @Get('fixed')
  fixedQuery(@Query('limit') limit: string = '10') {
    return this.nPlusOneService.fixedQuery(parseInt(limit));
  }
}
