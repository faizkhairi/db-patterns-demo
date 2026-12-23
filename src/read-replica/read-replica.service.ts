import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class ReadReplicaService {
  private replicaClient: PrismaClient;

  constructor(private prisma: PrismaService) {
    // Direct replica connection. In production, use Prisma's read replicas extension.
    this.replicaClient = new PrismaClient({
      datasources: {
        db: { url: process.env.REPLICA_DATABASE_URL || process.env.DATABASE_URL },
      },
    });
  }

  async readFromReplica() {
    return {
      source: 'replica (port 5441)',
      data: await this.replicaClient.product.findMany({ take: 10 }),
    };
  }

  async writeToReplica(name: string, category: string, price: number) {
    // Writes always go to primary regardless of method name
    return {
      source: 'primary (port 5440)',
      data: await this.prisma.product.create({ data: { name, category, price } }),
    };
  }
}
