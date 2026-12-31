export default function ContactPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-4xl font-bold mb-6">Contact</h1>
      <p className="text-muted-foreground mb-8">
        Une question, un signalement, une demande RGPD ? Contactez-nous.
      </p>
      <div className="space-y-3">
        <p><strong>Support :</strong> support@lycena.app</p>
        <p><strong>RGPD :</strong> rgpd@lycena.app</p>
        <p><strong>Urgences :</strong> urgent@lycena.app</p>
        <p><strong>Presse :</strong> presse@lycena.app</p>
      </div>
    </main>
  );
}
