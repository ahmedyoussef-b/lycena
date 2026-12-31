import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { notFound } from 'next/navigation';

export default async function PendingPage({ params }: { params: { classId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const membership = await prisma.classMembership.findUnique({ where: { classId_userId: { classId: params.classId, userId: session.user.id } }, include: { class: { include: { school: true } } } });
  if (!membership) notFound();
  const sponsors = await prisma.sponsorship.findMany({ where: { targetMembershipId: membership.id }, include: { sponsorUser: { select: { name: true, email: true } } }, orderBy: { createdAt: 'asc' } });
  const approvals = sponsors.filter(s => s.status === 'APPROVED').length;
  return (
    <main>
      <h1 className="text-2xl font-semibold">Demande d’adhésion</h1>
      <p className="mt-2 text-muted-foreground">{membership.class.name} — {membership.class.school.name}</p>
      <div className="mt-6 rounded-xl border bg-card p-6">
        <div className="text-sm">Statut : <span className="font-medium">{membership.status}</span></div>
        <div className="mt-2 text-sm">Parrainages validés : <span className="font-medium">{approvals} / 2</span></div>
        <ul className="mt-4 space-y-2">
          {sponsors.map(s => <li key={s.id} className="text-sm">{s.sponsorUser.name ?? s.sponsorUser.email} — {s.status}</li>)}
          {sponsors.length === 0 && <li className="text-sm text-muted-foreground">Aucun parrainage pour l’instant. Demande à 2 membres actifs de ta classe de te valider.</li>}
        </ul>
      </div>
    </main>
  );
}
