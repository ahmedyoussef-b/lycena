import Link from 'next/link';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';

export default async function DashboardPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const memberships = userId
    ? await prisma.classMembership.findMany({
        where: { userId },
        include: { class: { include: { school: true } } },
        orderBy: { createdAt: 'desc' },
      })
    : [];

  return (
    <main>
      <h1 className="text-3xl font-semibold">Bonjour {session?.user?.name ?? ''}</h1>
      <p className="mt-2 text-muted-foreground">Retrouve tes classes, gère tes consentements, et participe aux reconstitutions.</p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Link href="/search" className="rounded-xl border bg-card p-5 hover:bg-muted/30">
          <div className="font-medium">Retrouver ma classe</div>
          <div className="mt-1 text-sm text-muted-foreground">Recherche par ville, lycée, année.</div>
        </Link>
        <Link href="/settings/consents" className="rounded-xl border bg-card p-5 hover:bg-muted/30">
          <div className="font-medium">Mes consentements</div>
          <div className="mt-1 text-sm text-muted-foreground">Image, vidéo, mur public, mur lycée.</div>
        </Link>
        <Link href="/global" className="rounded-xl border bg-card p-5 hover:bg-muted/30">
          <div className="font-medium">Mur public global</div>
          <div className="mt-1 text-sm text-muted-foreground">Découvrir les souvenirs publiés.</div>
        </Link>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Mes classes</h2>
        <div className="mt-4 space-y-3">
          {memberships.length === 0 && (
            <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
              Aucune classe pour l’instant. <Link href="/search" className="underline">Lancer une recherche</Link>.
            </div>
          )}
          {memberships.map((m) => (
            <Link key={m.id} href={`/classes/${m.classId}`} className="block rounded-xl border bg-card p-5 hover:bg-muted/30">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium">{m.class.name} — {m.class.promoYear}</div>
                  <div className="text-sm text-muted-foreground">{m.class.school.name} · {m.class.school.city}</div>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs">{m.status}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
