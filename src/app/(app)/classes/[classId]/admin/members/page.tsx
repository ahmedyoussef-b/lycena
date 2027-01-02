'use client';
import { useEffect, useState } from 'react';

export default function ClassMembersAdminPage({ params }: { params: { classId: string } }) {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    const r = await fetch(`/api/classes/${params.classId}/members`);
    if (!r.ok) { setError('Impossible de charger (ou accès refusé).'); return; }
    const d = await r.json(); setItems(d.items ?? []);
  };
  useEffect(() => { load(); }, []);
  async function sponsor(targetMembershipId: string, decision: 'APPROVE' | 'REJECT') {
    setError(null);
    const r = await fetch('/api/sponsorships', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ targetMembershipId, decision }) });
    const d = await r.json();
    if (!r.ok) setError(d.error ?? 'Erreur'); else await load();
  }
  async function adminDecision(membershipId: string, action: 'APPROVE' | 'REJECT') {
    setError(null);
    const reason = action === 'REJECT' ? (window.prompt('Motif du refus (obligatoire)') ?? '') : undefined;
    if (action === 'REJECT' && (reason ?? '').trim().length < 3) { setError('REASON_REQUIRED'); return; }
    const r = await fetch(`/api/memberships/${membershipId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, reason }) });
    const d = await r.json();
    if (!r.ok) setError(d.error ?? 'Erreur'); else await load();
  }
  return (
    <main>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Membres / Parrainages</h1>
          <p className="mt-2 text-sm text-muted-foreground">Valide les demandes PENDING (2 parrainages requis) ou action admin directe.</p>
        </div>
        <a href={`/classes/${params.classId}/admin/wall`} className="rounded-md border px-3 py-2 text-sm">Configurer le mur</a>
      </div>
      {error && <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="mt-6 space-y-3">
        {items.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-xl border bg-card p-4">
            <div>
              <div className="font-medium">{m.user?.name ?? m.user?.email ?? m.userId}</div>
              <div className="text-xs text-muted-foreground">{m.status} · {m.proofText ?? ''}</div>
            </div>
            {m.status === 'PENDING' && (
              <div className="flex flex-wrap gap-2">
                <button onClick={() => sponsor(m.id, 'APPROVE')} className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground">Parrainer</button>
                <button onClick={() => sponsor(m.id, 'REJECT')} className="rounded-md border px-3 py-2 text-xs">Refuser (parrain)</button>
                <button onClick={() => adminDecision(m.id, 'APPROVE')} className="rounded-md border border-green-300 px-3 py-2 text-xs">Valider (admin)</button>
                <button onClick={() => adminDecision(m.id, 'REJECT')} className="rounded-md border border-red-300 px-3 py-2 text-xs">Rejeter (admin)</button>
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucun membre.</div>}
      </div>
    </main>
  );
}
