import { notFound } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { MediaUploader } from '@/components/media/MediaUploader';
import { FaceTagSuggestions } from '@/components/media/FaceTagSuggestions';
import { ReportDialog } from '@/components/media/ReportDialog';

export default async function ClassPage({ params }: { params: { classId: string } }) {
  const session = await auth();
  const cls = await prisma.class.findUnique({
    where: { id: params.classId },
    include: { school: true, _count: { select: { memberships: { where: { status: 'ACTIVE' } }, media: true } } },
  });
  if (!cls) notFound();

  const myMembership = session?.user?.id
    ? await prisma.classMembership.findUnique({ where: { classId_userId: { classId: cls.id, userId: session.user.id } } })
    : null;

  const media = await prisma.media.findMany({
    where: { classId: cls.id, status: { in: ['APPROVED', 'PUBLISHED'] } },
    orderBy: { createdAt: 'desc' },
    take: 24,
  });

  return (
    <main>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{cls.school.name} · {cls.school.city}</p>
          <h1 className="mt-1 text-3xl font-semibold">{cls.name} — Promo {cls.promoYear}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{cls._count.memberships} membres actifs · {cls._count.media} médias</p>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <div>Statut membre : {myMembership?.status ?? 'NON MEMBRE'}</div>
          <div className="mt-2 flex flex-col items-end gap-1">
            <Link href={`/classes/${cls.id}/reconstitution` as any} className="underline">Reconstitutions</Link>
            {!myMembership && session?.user?.id && (
              <Link href={`/classes/${cls.id}/pending`} className="underline">Voir demande / rejoindre</Link>
            )}
          </div>
        </div>
      </div>

      {myMembership?.status === 'ACTIVE' && (
        <div className="mt-8">
          <MediaUploader classId={cls.id} />
        </div>
      )}
      {!myMembership && (
        <div className="mt-8 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          Demande à rejoindre cette classe pour accéder au mur privé et publier des médias. <Link className="underline" href={`/classes/${cls.id}/pending`}>Page d’adhésion</Link>
        </div>
      )}

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Médias</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {media.length === 0 && <div className="col-span-full rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucun média publié pour l’instant.</div>}
          {media.map((m) => (
            <div key={m.id} className="overflow-hidden rounded-lg border bg-card p-3">
              <div className="aspect-video rounded bg-muted" />
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{m.caption ?? m.type} · {m.status}</span>
                <ReportDialog mediaId={m.id} />
              </div>
              <div className="mt-2"><FaceTagSuggestions mediaId={m.id} /></div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
