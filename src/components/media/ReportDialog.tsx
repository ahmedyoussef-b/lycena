'use client';
import { useState } from 'react';

export function ReportDialog({ mediaId }: { mediaId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  async function submit() {
    const r = await fetch(`/api/media/${mediaId}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) });
    const d = await r.json();
    setMsg(r.ok ? 'Signalement envoyé.' : (d.error ?? 'Erreur'));
    if (r.ok) { setReason(''); setOpen(false); }
  }
  return (
    <div>
      <button onClick={() => setOpen(v => !v)} className="text-xs underline">Signaler</button>
      {open && (
        <div className="mt-2 space-y-2">
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motif du signalement" className="w-full rounded-md border px-2 py-1 text-xs" />
          <button onClick={submit} className="rounded-md border px-2 py-1 text-xs">Envoyer</button>
        </div>
      )}
      {msg && <div className="mt-1 text-xs text-muted-foreground">{msg}</div>}
    </div>
  );
}
