import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  async transfer(fromId: string, toId: string, amount: number) {
    return this.prisma.$transaction(async (tx) => {
      const from = await tx.account.findUnique({ where: { id: fromId } });
      if (!from || from.balance < amount) {
        throw new BadRequestException('Insufficient balance');
      }
      const [deducted, credited] = await Promise.all([
        tx.account.update({ where: { id: fromId }, data: { balance: { decrement: amount } } }),
        tx.account.update({ where: { id: toId }, data: { balance: { increment: amount } } }),
      ]);
      return {
        from: deducted,
        to: credited,
        transferred: amount,
        note: 'Atomic: both updates committed together or both rolled back',
      };
    });
  }

  async getAccounts() {
    return this.prisma.account.findMany();
  }

  async seedAccounts() {
    await this.prisma.account.createMany({
      data: [
        { id: 'acc-alice', name: 'Alice', balance: 1000 },
        { id: 'acc-bob', name: 'Bob', balance: 500 },
      ],
      skipDuplicates: true,
    });
    return this.prisma.account.findMany();
  }
}
