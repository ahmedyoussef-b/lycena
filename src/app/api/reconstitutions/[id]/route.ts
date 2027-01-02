import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { withRlsContext } from "@/lib/rls";
import { requireActiveClassMember } from "@/lib/rbac";
import { ServiceError } from "@/lib/services/sponsorship";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const item = await prisma.reconstruction.findUnique({ where: { id: params.id }, include: { participants: true, class: { select: { id: true, name: true } } } });
  if (!item) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  try { await requireActiveClassMember(session.user.id, item.classId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }); }
  const scoped = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    return tx.reconstruction.findUnique({ where: { id: params.id }, include: { participants: true, class: { select: { id: true, name: true } } } });
  });
  return NextResponse.json({ item: scoped ?? item });
}
