import { Controller, Get, Post, Body } from '@nestjs/common';
import { TransactionsService } from './transactions.service';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get('accounts')
  getAccounts() {
    return this.transactionsService.getAccounts();
  }

  @Post('seed')
  seedAccounts() {
    return this.transactionsService.seedAccounts();
  }

  @Post('transfer')
  transfer(@Body() body: { fromId: string; toId: string; amount: number }) {
    return this.transactionsService.transfer(body.fromId, body.toId, body.amount);
  }
}
