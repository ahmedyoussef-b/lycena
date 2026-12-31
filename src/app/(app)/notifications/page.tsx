import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';

export default async function NotificationsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const items = await prisma.notification.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: 'desc' }, take: 50 });
  return (
    <main>
      <h1 className="text-2xl font-semibold">Notifications</h1>
      <div className="mt-6 space-y-3">
        {items.map(n => (
          <div key={n.id} className={`rounded-xl border p-4 ${n.readAt ? 'bg-card' : 'bg-accent/30'}`}>
            <div className="font-medium">{n.title}</div>
            {n.body && <div className="mt-1 text-sm text-muted-foreground">{n.body}</div>}
            <div className="mt-2 text-xs text-muted-foreground">{n.createdAt.toLocaleString('fr-FR')}</div>
          </div>
        ))}
        {items.length === 0 && <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucune notification.</div>}
      </div>
    </main>
  );
}
