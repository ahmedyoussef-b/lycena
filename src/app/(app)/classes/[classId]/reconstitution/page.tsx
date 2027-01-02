'use client';
import { useEffect, useState } from 'react';

export default function ClassReconstitutionPage({ params }: { params: { classId: string } }) {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState<'PHOTO' | 'VIDEO_SOUVENIR'>('PHOTO');
  const [title, setTitle] = useState('');

  const load = async () => {
    const r = await fetch(`/api/reconstitutions?classId=${params.classId}`);
    const d = await r.json();
    if (!r.ok) { setError(d.error ?? 'Erreur'); return; }
    setItems(d.items ?? []);
  };
  useEffect(() => { load(); }, []);

  async function generate() {
    setLoading(true); setError(null);
    const r = await fetch('/api/reconstitutions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classId: params.classId, type, title: title || undefined }) });
    const d = await r.json();
    setLoading(false);
    if (!r.ok) { setError(d.error ?? 'Erreur'); return; }
    setTitle('');
    await load();
  }

  async function publish(id: string) {
    setError(null);
    const r = await fetch(`/api/reconstitutions/${id}/publish`, { method: 'POST' });
    const d = await r.json();
    if (!r.ok) { setError(d.error ?? 'Erreur'); return; }
    await load();
  }

  return (
    <main>
      <h1 className="text-2xl font-semibold">Reconstitutions</h1>
      <p className="mt-2 text-sm text-muted-foreground">Génère une reconstitution à partir des participants consentants (mock MVP, sans deepfake). Le partage/publication est bloqué si un participant inclus n'est pas consentant.</p>
      {error && <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="mt-6 rounded-xl border bg-card p-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-sm">Type
            <select value={type} onChange={e => setType(e.target.value as any)} className="mt-1 w-full rounded-md border px-3 py-2">
              <option value="PHOTO">Photo</option>
              <option value="VIDEO_SOUVENIR">Vidéo souvenir</option>
            </select>
          </label>
          <label className="text-sm md:col-span-2">Titre (optionnel)
            <input value={title} onChange={e => setTitle(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" placeholder="Ex: Photo de classe 2005" />
          </label>
        </div>
        <button disabled={loading} onClick={generate} className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">{loading ? 'Génération...' : 'Générer'}</button>
      </div>

      <div className="mt-6 space-y-3">
        {items.map((r) => (
          <div key={r.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-medium">{r.title ?? r.type} <span className="text-xs text-muted-foreground">({r.type})</span></div>
                <div className="text-xs text-muted-foreground">Statut: {r.status} · Participants: {r.participants?.length ?? 0} · Inclus: {(r.participants ?? []).filter((p: any) => p.included).length}</div>
                {r.outputKey && <div className="mt-1 text-xs text-muted-foreground break-all">Sortie: {r.outputKey}</div>}
              </div>
              <div className="flex gap-2">
                {r.status !== 'PUBLISHED' && <button onClick={() => publish(r.id)} className="rounded-md border px-3 py-2 text-xs">Publier/Partager</button>}
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucune reconstitution pour cette classe.</div>}
      </div>
    </main>
  );
}
