import { Controller, Get, Post, Body } from '@nestjs/common';
import { ReadReplicaService } from './read-replica.service';

@Controller('read-replica')
export class ReadReplicaController {
  constructor(private readonly readReplicaService: ReadReplicaService) {}

  @Get('products')
  readFromReplica() {
    return this.readReplicaService.readFromReplica();
  }

  @Post('products')
  writeToReplica(@Body() body: { name: string; category: string; price: number }) {
    return this.readReplicaService.writeToReplica(body.name, body.category, body.price);
  }
}
