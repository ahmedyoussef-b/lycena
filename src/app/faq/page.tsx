export default function FaqPage() {
  const faqs = [
    {
      q: 'Comment fonctionne la reconstitution ?',
      a: "La reconstitution est composée uniquement des élèves et professeurs ayant donné leur consentement, à partir des photos fournies. Pas de voix synthétisée, pas de lip-sync.",
    },
    {
      q: "Est-ce que c'est un deepfake ?",
      a: "Non. Lycena ne génère ni voix ni visage à partir de rien. C'est une composition basée sur des médias réels fournis et consentis.",
    },
    {
      q: 'Mes données sont-elles protégées ?',
      a: "Oui. Consentements granulaires (image, vidéo, mur public, mur lycée), révocables, tracés. Hébergement UE, droit à l'effacement (RGPD).",
    },
    {
      q: 'Comment devenir admin de ma classe ?',
      a: "Un membre actif peut demander le rôle. La demande est validée selon la gouvernance (admin lycée / admin général) et tracée.",
    },
    {
      q: 'Que se passe-t-il si je refuse ?',
      a: "Le refus est définitif pour les usages concernés (notamment reconstitution IA). La personne n'est pas re-proposée.",
    },
    {
      q: 'Combien ça coûte ?',
      a: "L'usage de base est gratuit (mur collaboratif, consentements, consultation). Des options premium pourront être ajoutées plus tard.",
    },
  ];

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold mb-8">Questions fréquentes</h1>
      <div className="space-y-4">
        {faqs.map((f) => (
          <details key={f.q} className="rounded-lg border p-4">
            <summary className="cursor-pointer font-semibold">{f.q}</summary>
            <p className="mt-2 text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
