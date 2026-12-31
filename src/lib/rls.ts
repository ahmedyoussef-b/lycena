import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from './db';

/**
 * Execute queries within a transaction that sets Neon/Postgres RLS session context.
 * Use for all user-scoped server actions/routes.
 */
export async function withRlsContext<T>(
  params: { userId?: string | null; isPlatformAdmin?: boolean },
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  client: PrismaClient = prisma,
): Promise<T> {
  return client.$transaction(async (tx) => {
    // SET LOCAL does not accept bind parameters in all drivers; use set_config.
    await tx.$executeRaw`SELECT set_config('app.user_id', ${params.userId ?? ''}, true)`;
    await tx.$executeRaw`SELECT set_config('app.is_platform_admin', ${params.isPlatformAdmin ? 'true' : 'false'}, true)`;
    return fn(tx);
  });
}
