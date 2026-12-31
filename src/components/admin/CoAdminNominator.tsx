'use client';
import { useState } from 'react';

export function CoAdminNominator({ scope, classId, schoolId }: { scope: 'CLASS' | 'SCHOOL'; classId?: string; schoolId?: string }) {
  const [nomineeUserId, setNomineeUserId] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  async function submit() {
    setMsg(null);
    const r = await fetch('/api/co-admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope, classId, schoolId, nomineeUserId }) });
    const d = await r.json();
    setMsg(r.ok ? 'Co-admin nommé.' : (d.error ?? 'Erreur'));
  }
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="font-medium">Nommer un co-admin</div>
      <p className="mt-1 text-xs text-muted-foreground">Nomination directe, révocable, tracée (R-G04).</p>
      <div className="mt-3 flex gap-2">
        <input value={nomineeUserId} onChange={(e) => setNomineeUserId(e.target.value)} placeholder="ID utilisateur (membre actif)" className="flex-1 rounded-md border px-3 py-2 text-sm" />
        <button onClick={submit} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">Nommer</button>
      </div>
      {msg && <div className="mt-2 text-sm text-muted-foreground">{msg}</div>}
    </div>
  );
}
