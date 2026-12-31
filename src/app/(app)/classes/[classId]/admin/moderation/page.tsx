'use client';
import { useEffect, useState } from 'react';

export default function ModerationPage({ params }: { params: { classId: string } }) {
  const [items, setItems] = useState<any[]>([]);
  const load = async () => { const r = await fetch(`/api/moderation/queue?classId=${params.classId}`); const d = await r.json(); setItems(d.items ?? []); };
  useEffect(() => { load(); }, []);
  async function act(mediaId: string, action: string) { await fetch(`/api/moderation/${mediaId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) }); await load(); }
  return (
    <main>
      <h1 className="text-2xl font-semibold">Modération — Classe</h1>
      <p className="mt-2 text-sm text-muted-foreground">File FIFO des médias à modérer.</p>
      <div className="mt-6 space-y-3">
        {items.map(m => (
          <div key={m.id} className="flex items-center justify-between rounded-xl border bg-card p-4">
            <div><div className="font-medium">{m.caption ?? m.originalKey}</div><div className="text-xs text-muted-foreground">{m.status} · {m.type}</div></div>
            <div className="flex gap-2">
              <button onClick={() => act(m.id, 'APPROVE')} className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground">Approuver</button>
              <button onClick={() => act(m.id, 'REJECT')} className="rounded-md border px-3 py-2 text-xs">Rejeter</button>
              <button onClick={() => act(m.id, 'REMOVE')} className="rounded-md border px-3 py-2 text-xs">Supprimer</button>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucun média en attente.</div>}
      </div>
    </main>
  );
}
