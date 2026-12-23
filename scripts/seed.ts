import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding 100,000 products...');
  const categories = ['Electronics', 'Clothing', 'Books', 'Sports', 'Home', 'Food', 'Toys', 'Tools'];
  const batchSize = 1000;
  let seeded = 0;

  for (let batch = 0; batch < 100; batch++) {
    const data = Array.from({ length: batchSize }, (_, i) => ({
      name: `Product ${batch * batchSize + i + 1}`,
      category: categories[(batch * batchSize + i) % categories.length],
      price: Math.round(Math.random() * 10000) / 100,
    }));
    await prisma.product.createMany({ data });
    seeded += batchSize;
    if (batch % 10 === 0) console.log(`  ${seeded} products seeded...`);
  }

  console.log('Seeding 1,000 authors with 10 posts each...');
  for (let i = 0; i < 1000; i++) {
    await prisma.author.create({
      data: {
        name: `Author ${i + 1}`,
        email: `author${i + 1}@example.com`,
        posts: {
          create: Array.from({ length: 10 }, (_, j) => ({
            title: `Post ${j + 1} by Author ${i + 1}`,
            content: `Content for post ${j + 1} — demonstrating N+1 query patterns`,
          })),
        },
      },
    });
    if (i % 100 === 0) console.log(`  ${i + 1} authors seeded...`);
  }

  console.log('Seeding demo accounts for transactions...');
  await prisma.account.createMany({
    data: [
      { id: 'acc-alice', name: 'Alice', balance: 1000 },
      { id: 'acc-bob', name: 'Bob', balance: 500 },
    ],
    skipDuplicates: true,
  });

  // Fresh planner statistics, so the plans of the indexing endpoints are stable.
  await prisma.$executeRawUnsafe('ANALYZE');

  console.log('Done: 100k products, 1k authors, 10k posts, 2 accounts');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
