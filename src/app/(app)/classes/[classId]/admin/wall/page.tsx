'use client';
import { useEffect, useState } from 'react';

const EVENTS = [
  { value: 'SET_READ_ONLY', label: 'Lecture seule' },
  { value: 'DISABLE', label: 'Désactiver' },
  { value: 'ENABLE', label: 'Activer' },
  { value: 'ARCHIVE', label: 'Archiver' },
  { value: 'REACTIVATE', label: 'Réactiver (lecture seule)' },
];

const VISIBILITIES = [
  { value: 'LYCEE_ONLY', label: 'Lycée uniquement' },
  { value: 'SITE_PUBLIC', label: 'Public site' },
  { value: 'LINK_ONLY', label: 'Lien uniquement' },
  { value: 'DISABLED', label: 'Désactivé' },
];

export default function ClassWallAdminPage({ params }: { params: { classId: string } }) {
  const [wall, setWall] = useState<any>(null);
  const [event, setEvent] = useState('SET_READ_ONLY');
  const [visibility, setVisibility] = useState('LYCEE_ONLY');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const r = await fetch(`/api/classes/${params.classId}/wall`);
    const d = await r.json();
    if (!r.ok) { setError(d.error ?? 'Erreur'); return; }
    setWall(d.item);
    if (d.item?.visibility) setVisibility(d.item.visibility);
  };
  useEffect(() => { load(); }, []);

  async function submit() {
    if (!wall) return;
    setLoading(true); setError(null);
    const r = await fetch(`/api/walls/${wall.id}/transitions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, visibility, reason: reason || undefined }) });
    const d = await r.json();
    setLoading(false);
    if (!r.ok) { setError(d.error ?? 'Erreur'); return; }
    setReason('');
    await load();
  }

  return (
    <main>
      <h1 className="text-2xl font-semibold">Mur — Administration</h1>
      <p className="mt-2 text-sm text-muted-foreground">Configurer l'état et la visibilité du mur de classe (transitions tracées).</p>
      {error && <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {wall && (
        <div className="mt-6 space-y-4">
          <div className="rounded-xl border bg-card p-4 text-sm">
            <div>État actuel : <span className="font-medium">{wall.state}</span></div>
            <div className="mt-1">Visibilité : <span className="font-medium">{wall.visibility}</span></div>
          </div>
          <div className="rounded-xl border bg-card p-4 space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm">Transition
                <select value={event} onChange={e => setEvent(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2">
                  {EVENTS.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                </select>
              </label>
              <label className="text-sm">Visibilité
                <select value={visibility} onChange={e => setVisibility(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2">
                  {VISIBILITIES.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                </select>
              </label>
            </div>
            <label className="text-sm block">Motif (recommandé)
              <input value={reason} onChange={e => setReason(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" placeholder="Raison du changement" />
            </label>
            <button disabled={loading} onClick={submit} className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">{loading ? '...' : 'Appliquer'}</button>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <div className="text-sm font-medium">Historique récent</div>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {(wall.stateChanges ?? []).map((c: any) => (
                <li key={c.id}>{new Date(c.createdAt).toLocaleString()} — {c.oldState} → {c.newState} ({c.oldVisibility} → {c.newVisibility}) {c.reason ? `· ${c.reason}` : ''}</li>
              ))}
              {(wall.stateChanges ?? []).length === 0 && <li>Aucun changement.</li>}
            </ul>
          </div>
        </div>
      )}
    </main>
  );
}
