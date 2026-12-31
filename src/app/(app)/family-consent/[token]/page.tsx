'use client';
import { useEffect, useState } from 'react';

export default function FamilyConsentPage({ params }: { params: { token: string } }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => { fetch(`/api/family-consent/${params.token}`).then(r => r.json()).then(d => { if (d.error) setError(d.error); else setData(d.item); }); }, [params.token]);

  async function decide(decision: 'APPROVE' | 'REJECT') {
    const res = await fetch(`/api/family-consent/${params.token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision }) });
    const d = await res.json();
    if (!res.ok) setError(d.error ?? 'Erreur'); else setDone(decision === 'APPROVE' ? 'Consentement enregistré. Merci.' : 'Refus enregistré.');
  }

  if (error) return <main className="mx-auto max-w-xl p-8"><h1 className="text-2xl font-semibold">Lien invalide</h1><p className="mt-2 text-muted-foreground">{error}</p></main>;
  if (!data) return <main className="mx-auto max-w-xl p-8">Chargement…</main>;
  if (done) return <main className="mx-auto max-w-xl p-8"><h1 className="text-2xl font-semibold">Merci</h1><p className="mt-2">{done}</p></main>;

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-2xl font-semibold">Consentement famille / ayant droit</h1>
      <p className="mt-2 text-sm text-muted-foreground">Concerne : {data.teacher ? `${data.teacher.firstName} ${data.teacher.lastName}` : 'Personne concernée'} {data.class ? `(${data.class.name} — ${data.class.school?.name ?? ''})` : ''}</p>
      <p className="mt-4 text-sm">Bonjour {data.familyName} ({data.relation}). Vous pouvez autoriser ou refuser l'utilisation de l'image dans les reconstitutions de classe. Le refus est définitif.</p>
      <div className="mt-6 flex gap-3">
        <button onClick={() => decide('APPROVE')} className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">Autoriser</button>
        <button onClick={() => decide('REJECT')} className="rounded-md border px-4 py-2 text-sm">Refuser</button>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">D-25: lien valable 30 jours. TODO: upload PDF signé.</p>
    </main>
  );
}
