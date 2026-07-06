import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NPlusOneService {
  constructor(private prisma: PrismaService) {}

  async badQuery(limit: number = 10) {
    const start = Date.now();
    const authors = await this.prisma.author.findMany({ take: limit });
    const result = [];
    for (const author of authors) {
      const posts = await this.prisma.post.findMany({ where: { authorId: author.id } });
      result.push({ ...author, posts });
    }
    const duration = Date.now() - start;
    return {
      queryCount: 1 + authors.length,
      durationMs: duration,
      pattern: 'N+1: 1 SELECT authors + N SELECT posts (one per author)',
      data: result,
    };
  }

  async fixedQuery(limit: number = 10) {
    const start = Date.now();
    const authors = await this.prisma.author.findMany({
      take: limit,
      include: { posts: true },
    });
    const duration = Date.now() - start;
    return {
      queryCount: 2,
      durationMs: duration,
      pattern: 'Fixed: SELECT authors + SELECT posts WHERE authorId IN (...)',
      data: authors,
    };
  }
}
