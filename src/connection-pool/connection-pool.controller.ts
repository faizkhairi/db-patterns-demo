import { Controller, Get } from '@nestjs/common';
import { ConnectionPoolService } from './connection-pool.service';

@Controller('connection-pool')
export class ConnectionPoolController {
  constructor(private readonly connectionPoolService: ConnectionPoolService) {}

  @Get('stats')
  getStats() {
    return this.connectionPoolService.getConnectionStats();
  }
}
