import { PrismaClient } from '@prisma/client';

export const db = new PrismaClient({
  datasources: { db: { url: process.env.DATABASE_URL } },
});

export async function disconnectDb() {
  await db.$disconnect();
}
