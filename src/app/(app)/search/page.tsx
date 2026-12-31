import Link from 'next/link';
import { prisma } from '@/lib/db';

export default async function SearchPage({ searchParams }: { searchParams: { q?: string; city?: string } }) {
  const q = (searchParams.q ?? '').trim();
  const city = (searchParams.city ?? '').trim();

  const classes = (q || city)
    ? await prisma.class.findMany({
        where: {
          ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { school: { name: { contains: q, mode: 'insensitive' } } }] } : {}),
          ...(city ? { school: { city: { contains: city, mode: 'insensitive' } } } : {}),
          status: 'ACTIVE',
        },
        include: { school: true, _count: { select: { memberships: { where: { status: 'ACTIVE' } } } } },
        take: 30,
        orderBy: [{ promoYear: 'desc' }, { name: 'asc' }],
      })
    : [];

  return (
    <main>
      <h1 className="text-3xl font-semibold">Retrouver ma classe</h1>
      <p className="mt-2 text-muted-foreground">Recherche par ville, lycée ou nom de classe.</p>

      <form className="mt-6 grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-3">
        <input name="q" defaultValue={q} placeholder="Lycée ou classe (ex: Victor Hugo, Terminale S2)" className="rounded-md border px-3 py-2 text-sm md:col-span-2" />
        <input name="city" defaultValue={city} placeholder="Ville" className="rounded-md border px-3 py-2 text-sm" />
        <button className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground md:col-span-3 md:w-fit" type="submit">Rechercher</button>
      </form>

      <div className="mt-8 space-y-3">
        {q || city ? classes.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucun résultat. Essayez une autre ville ou un autre nom.</div>
        ) : classes.map((c) => (
          <Link key={c.id} href={`/classes/${c.id}`} className="block rounded-xl border bg-card p-5 hover:bg-muted/30">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{c.name} — Promo {c.promoYear}</div>
                <div className="text-sm text-muted-foreground">{c.school.name} · {c.school.city}</div>
              </div>
              <div className="text-xs text-muted-foreground">{c._count.memberships} membres actifs</div>
            </div>
          </Link>
        )) : (
          <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Saisis une ville ou un lycée pour lancer la recherche.</div>
        )}
      </div>
    </main>
  );
}
