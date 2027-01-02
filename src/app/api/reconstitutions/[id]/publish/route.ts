import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { publishClassReconstruction } from "@/lib/services/reconstruction";
import { ServiceError } from "@/lib/services/sponsorship";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  try {
    const item = await publishClassReconstruction({
      actorId: session.user.id,
      isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin),
      reconstructionId: params.id,
    });
    return NextResponse.json({ item });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
