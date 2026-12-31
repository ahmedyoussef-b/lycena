import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="border-b bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="text-xl font-semibold tracking-tight">REVIVRE</div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/search" className="hover:underline">Retrouver ma classe</Link>
            <Link href="/faq" className="hover:underline">FAQ</Link>
            <Link href="/login" className="rounded-md bg-primary px-4 py-2 text-primary-foreground">Se connecter</Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">Nom de code : lycena</p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-tight tracking-tight">
          Retrouve ta classe. <br />Revois ton prof. <span className="text-muted-foreground">Sans jamais trahir personne.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          Un mur collaboratif pour rassembler photos et souvenirs, puis une reconstitution de classe — uniquement avec les personnes consentantes. Pas de deepfake.
        </p>
        <div className="mt-10 flex gap-4">
          <Link href="/search" className="rounded-md bg-primary px-6 py-3 text-primary-foreground">Retrouver ma classe</Link>
          <Link href="/global" className="rounded-md border px-6 py-3">Voir le mur public</Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-20 md:grid-cols-3">
        {[
          { title: 'Consentement d’abord', desc: '4 consentements séparés, révocables, tracés. Aucun usage sans accord.' },
          { title: 'Reconstitution éthique', desc: 'Uniquement les personnes consentantes. Pas de voix synthétique, pas de deepfake.' },
          { title: 'Murs vivants', desc: 'Mur privé de classe, mur public, mur lycée — avec modération et gouvernance.' },
        ].map((c) => (
          <div key={c.title} className="rounded-xl border bg-card p-6">
            <h2 className="font-semibold">{c.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{c.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
