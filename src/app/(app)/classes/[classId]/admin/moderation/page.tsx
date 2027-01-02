'use client';
import { useEffect, useState } from 'react';

export default function ModerationPage({ params }: { params: { classId: string } }) {
  const [items, setItems] = useState<any[]>([]);
  const [reason, setReason] = useState<Record<string, string>>({});
  const load = async () => { const r = await fetch(`/api/moderation/queue?classId=${params.classId}`); const d = await r.json(); setItems(d.items ?? []); };
  useEffect(() => { load(); }, []);
  async function act(mediaId: string, action: string) {
    await fetch(`/api/moderation/${mediaId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, reason: reason[mediaId] || undefined }) });
    await load();
  }
  return (
    <main>
      <h1 className="text-2xl font-semibold">Modération — Classe</h1>
      <p className="mt-2 text-sm text-muted-foreground">File des médias signalés / en attente. Les actions sont journalisées.</p>
      <div className="mt-6 space-y-3">
        {items.map(m => (
          <div key={m.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{m.caption ?? m.originalKey}</div>
                <div className="text-xs text-muted-foreground">{m.status} · {m.type} · signalements: {m._count?.reports ?? 0}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => act(m.id, 'APPROVE')} className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground">Approuver</button>
                <button onClick={() => act(m.id, 'REJECT')} className="rounded-md border px-3 py-2 text-xs">Rejeter</button>
                <button onClick={() => act(m.id, 'REMOVE')} className="rounded-md border px-3 py-2 text-xs">Supprimer</button>
              </div>
            </div>
            {m.reports?.length > 0 && (
              <div className="mt-3 rounded-md bg-muted/50 p-3 text-xs">
                <div className="font-medium mb-1">Signalements ouverts</div>
                {m.reports.map((r: any) => (
                  <div key={r.id} className="text-muted-foreground">• {r.reason}{r.details ? ` — ${r.details}` : ''}</div>
                ))}
              </div>
            )}
            <input
              value={reason[m.id] ?? ''}
              onChange={(e) => setReason({ ...reason, [m.id]: e.target.value })}
              placeholder="Motif de modération (optionnel)"
              className="mt-3 w-full rounded-md border px-3 py-2 text-xs"
            />
          </div>
        ))}
        {items.length === 0 && <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Aucun média en attente.</div>}
      </div>
    </main>
  );
}
