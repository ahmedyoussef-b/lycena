'use client';
import { useEffect, useState } from 'react';

export default function PromotionsPage({ params }: { params: { classId: string } }) {
  const [items, setItems] = useState<any[]>([]);
  const load = async () => { const r = await fetch(`/api/media/promotions?classId=${params.classId}&status=PENDING`); const d = await r.json(); setItems(d.items ?? []); };
  useEffect(() => { load(); }, []);
  async function decide(id: string, decision: 'APPROVE' | 'REJECT') {
    await fetch(`/api/media/promotions/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision }) });
    await load();
  }
  return (
    <main>
      <h1 className="text-2xl font-semibold">Promotions média (public)</h1>
      <p className="mt-2 text-sm text-muted-foreground">Valider les promotions. Les médias avec visages non consentants doivent être floutés avant publication.</p>
      <div className="mt-6 space-y-3">
        {items.map(p => (
          <div key={p.id} className="flex items-center justify-between rounded-xl border bg-card p-4">
            <div><div className="font-medium">{p.media?.caption ?? p.mediaId}</div><div className="text-xs text-muted-foreground">{p.status} · motif: {p.motif ?? '-'}</div></div>
            <div className="flex gap-2">
              <button onClick={() => decide(p.id, 'APPROVE')} className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground">Approuver</button>
              <button onClick={() => decide(p.id, 'REJECT')} className="rounded-md border px-3 py-2 text-xs">Rejeter</button>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucune promotion en attente.</div>}
      </div>
    </main>
  );
}
