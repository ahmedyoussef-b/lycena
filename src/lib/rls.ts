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
    // Run as non-owner app role when available so RLS policies are enforced.
    // (Owners bypass RLS unless FORCE RLS is set; A+B remediation uses both.)
    try {
      await tx.$executeRawUnsafe(`SET LOCAL ROLE app_role`);
    } catch (e) {
      if (process.env.NODE_ENV === 'production') throw e;
      // Dev/test fallback when app_role is not provisioned locally.
      console.warn('[rls] SET LOCAL ROLE app_role failed (non-prod fallback):', (e as Error).message);
    }
    // SET LOCAL does not accept bind parameters in all drivers; use set_config.
    await tx.$executeRaw`SELECT set_config('app.user_id', ${params.userId ?? ''}, true)`;
    await tx.$executeRaw`SELECT set_config('app.is_platform_admin', ${params.isPlatformAdmin ? 'true' : 'false'}, true)`;
    return fn(tx);
  });
}
