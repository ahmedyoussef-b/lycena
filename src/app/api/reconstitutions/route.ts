import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { createClassReconstruction, listClassReconstitutions } from "@/lib/services/reconstruction";
import { ServiceError } from "@/lib/services/sponsorship";

const createSchema = z.object({
  classId: z.string().min(1),
  type: z.enum(["PHOTO", "VIDEO_SOUVENIR"]),
  title: z.string().max(120).optional(),
  description: z.string().max(500).optional(),
});

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const classId = searchParams.get("classId");
  if (!classId) return NextResponse.json({ error: "CLASS_ID_REQUIRED" }, { status: 400 });
  try {
    const items = await listClassReconstitutions({ actorId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin), classId });
    return NextResponse.json({ items });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = createSchema.parse(await req.json());
  try {
    const item = await createClassReconstruction({
      actorId: session.user.id,
      isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin),
      classId: body.classId,
      type: body.type,
      title: body.title,
      description: body.description,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    console.error('[reconstitutions.create] failed', e);
    return NextResponse.json({ error: "INTERNAL_ERROR", detail: e?.message ?? String(e) }, { status: 500 });
  }
}
