'use client';
import { useEffect, useState } from 'react';

export function FaceTagSuggestions({ mediaId }: { mediaId: string }) {
  const [data, setData] = useState<{ suggestions: any[]; tags: any[] }>({ suggestions: [], tags: [] });
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    const r = await fetch(`/api/media/${mediaId}/tags`);
    const d = await r.json();
    if (!r.ok) { setError(d.error ?? 'Erreur'); return; }
    setData({ suggestions: d.suggestions ?? [], tags: d.tags ?? [] });
  };
  useEffect(() => { void load(); }, [mediaId]);
  async function decide(tagId: string, decision: 'ACCEPT' | 'REJECT') {
    const r = await fetch(`/api/media/${mediaId}/tags/${tagId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision }) });
    if (!r.ok) { const d = await r.json(); setError(d.error ?? 'Erreur'); return; }
    await load();
  }
  return (
    <div className="rounded-lg border p-3">
      <div className="text-sm font-medium">Tags / suggestions</div>
      {error && <div className="mt-2 text-xs text-red-600">{error}</div>}
      <div className="mt-2 space-y-2">
        {data.suggestions.map((s) => (
          <div key={s.id} className="flex items-center justify-between text-xs">
            <span>{s.targetType} · {s.suggestedUserId ?? s.suggestedTeacherId ?? 'inconnu'} · {(s.confidence * 100).toFixed(0)}% · {s.status}</span>
            {s.status === 'PENDING' && (
              <div className="flex gap-1">
                <button onClick={() => decide(s.id, 'ACCEPT')} className="rounded border px-2 py-1">Valider</button>
                <button onClick={() => decide(s.id, 'REJECT')} className="rounded border px-2 py-1">Rejeter</button>
              </div>
            )}
          </div>
        ))}
        {data.suggestions.length === 0 && <div className="text-xs text-muted-foreground">Aucune suggestion (MVP mock). Les tags validés apparaîtront ici.</div>}
      </div>
    </div>
  );
}
