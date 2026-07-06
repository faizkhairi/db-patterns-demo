import { Controller, Get, Query } from '@nestjs/common';
import { IndexingService } from './indexing.service';

@Controller('indexing')
export class IndexingController {
  constructor(private readonly indexingService: IndexingService) {}

  @Get('slow')
  slowQuery(@Query('category') category: string = 'Electronics') {
    return this.indexingService.slowQuery(category);
  }

  @Get('fast')
  fastQuery(@Query('category') category: string = 'Electronics') {
    return this.indexingService.fastQuery(category);
  }

  @Get('count')
  getCount() {
    return this.indexingService.getProductCount();
  }
}
