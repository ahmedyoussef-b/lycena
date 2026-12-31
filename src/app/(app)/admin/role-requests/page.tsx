'use client';
import { useEffect, useState } from 'react';

export default function AdminRoleRequestsPage() {
  const [items, setItems] = useState<any[]>([]);
  const load = async () => { const r = await fetch('/api/role-requests'); const d = await r.json(); setItems(d.items ?? []); };
  useEffect(() => { load(); }, []);
  async function decide(id: string, kind: 'approve' | 'reject') {
    const decisionReason = kind === 'reject' ? (window.prompt('Motif de rejet (obligatoire)') ?? '') : undefined;
    if (kind === 'reject' && (decisionReason ?? '').trim().length < 3) return;
    await fetch(`/api/role-requests/${id}/${kind}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decisionReason }) });
    await load();
  }
  return (
    <main>
      <h1 className="text-2xl font-semibold">Demandes de rôle</h1>
      <p className="mt-2 text-sm text-muted-foreground">Validation admin (motif obligatoire en cas de rejet).</p>
      <div className="mt-6 space-y-3">
        {items.map((r) => (
          <div key={r.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{r.roleType} — {r.status}</div>
                <div className="mt-1 text-sm text-muted-foreground">{r.reason}</div>
              </div>
              {r.status === 'PENDING' && (
                <div className="flex gap-2">
                  <button onClick={() => decide(r.id, 'approve')} className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground">Approuver</button>
                  <button onClick={() => decide(r.id, 'reject')} className="rounded-md border px-3 py-2 text-xs">Rejeter</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucune demande.</div>}
      </div>
    </main>
  );
}
