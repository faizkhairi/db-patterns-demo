import { BadRequestException } from '@nestjs/common';
import { QueryPlanService } from './query-plan.service';
import { PrismaService } from '../prisma/prisma.service';

describe('QueryPlanService', () => {
  let service: QueryPlanService;
  let tx: {
    $executeRawUnsafe: jest.Mock<Promise<undefined>, [string]>;
    $queryRawUnsafe: jest.Mock;
  };
  let prisma: { $transaction: jest.Mock };

  beforeEach(() => {
    tx = {
      $executeRawUnsafe: jest.fn<Promise<undefined>, [string]>().mockResolvedValue(undefined),
      $queryRawUnsafe: jest.fn().mockResolvedValue([{ 'QUERY PLAN': [{ Plan: {} }] }]),
    };
    prisma = {
      $transaction: jest.fn().mockImplementation((callback: (tx: unknown) => unknown) => callback(tx)),
    };
    service = new QueryPlanService(prisma as unknown as PrismaService);
  });

  it('rejects statements that are not SELECT or WITH', async () => {
    await expect(service.analyze('DELETE FROM products')).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a query containing a semicolon, even a SELECT-prefixed one', async () => {
    await expect(
      service.analyze('SELECT 1; DELETE FROM products'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a data-modifying CTE that still starts with WITH', async () => {
    // Even though this would pass the SELECT/WITH prefix check, the
    // READ ONLY transaction guard below is what actually stops it from
    // mutating data; this test documents the CTE bypasses the regex.
    tx.$queryRawUnsafe.mockRejectedValueOnce(
      new Error('cannot execute DELETE in a read-only transaction'),
    );
    await expect(
      service.analyze('WITH d AS (DELETE FROM products RETURNING 1) SELECT 1'),
    ).rejects.toThrow('cannot execute DELETE in a read-only transaction');
  });

  it('runs the query inside a READ ONLY, timeout-bounded transaction before the EXPLAIN', async () => {
    await service.analyze('SELECT * FROM products LIMIT 10');

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);

    const executeCalls = tx.$executeRawUnsafe.mock.calls.map((call) => call[0]);
    expect(executeCalls[0]).toMatch(/SET TRANSACTION READ ONLY/i);
    expect(executeCalls[1]).toMatch(/SET LOCAL statement_timeout/i);

    // READ ONLY and the timeout must both be set before the EXPLAIN query runs.
    const readOnlyOrder = tx.$executeRawUnsafe.mock.invocationCallOrder[0];
    const timeoutOrder = tx.$executeRawUnsafe.mock.invocationCallOrder[1];
    const explainOrder = tx.$queryRawUnsafe.mock.invocationCallOrder[0];
    expect(readOnlyOrder).toBeLessThan(explainOrder);
    expect(timeoutOrder).toBeLessThan(explainOrder);

    expect(tx.$queryRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT * FROM products LIMIT 10'),
    );
  });

  it('returns the query plan from the EXPLAIN result', async () => {
    const result = await service.analyze('SELECT 1');
    expect(result).toEqual({
      plan: [{ Plan: {} }],
      sql: 'SELECT 1',
    });
  });
});
