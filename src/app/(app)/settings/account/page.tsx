'use client';

import { useState } from 'react';

export default function AccountSettingsPage() {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onExport() {
    setStatus(null);
    const res = await fetch('/api/account/export');
    if (!res.ok) { setStatus('Export impossible.'); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'account-export.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Export téléchargé.');
  }

  async function onDelete() {
    const ok = window.confirm('Supprimer/anonymiser ton compte ? Cette action est irréversible.');
    if (!ok) return;
    setLoading(true);
    setStatus(null);
    const res = await fetch('/api/account', { method: 'DELETE' });
    setLoading(false);
    if (!res.ok) { setStatus('Suppression impossible.'); return; }
    setStatus('Compte supprimé/anonymisé. Déconnexion...');
    setTimeout(() => { window.location.href = '/api/auth/signout'; }, 1000);
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Mon compte (RGPD)</h1>
      <p className="mt-2 text-sm text-muted-foreground">Exporter ou supprimer tes données personnelles.</p>

      <div className="mt-8 space-y-4">
        <div className="rounded-lg border p-4">
          <h2 className="font-medium">Exporter mes données</h2>
          <p className="mt-1 text-sm text-muted-foreground">Télécharge un export JSON de tes données.</p>
          <button className="mt-3 rounded-md border px-4 py-2 text-sm" onClick={onExport}>Exporter</button>
        </div>

        <div className="rounded-lg border border-red-200 p-4">
          <h2 className="font-medium text-red-700">Supprimer mon compte</h2>
          <p className="mt-1 text-sm text-muted-foreground">Anonymise ton compte et invalide tes sessions. Action irréversible.</p>
          <button className="mt-3 rounded-md bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50" disabled={loading} onClick={onDelete}>
            {loading ? 'Suppression...' : 'Supprimer mon compte'}
          </button>
        </div>
      </div>

      {status && <p className="mt-4 text-sm">{status}</p>}
    </main>
  );
}
