'use client';
import { useState } from 'react';

export default function FamilyConsentAdminPage({ params }: { params: { schoolId: string } }) {
  const [form, setForm] = useState({ targetType: 'TEACHER', teacherId: '', familyName: '', familyEmail: '', relation: '' });
  const [result, setResult] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    const r = await fetch('/api/family-consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, schoolId: params.schoolId, teacherId: form.teacherId || undefined }) });
    const d = await r.json();
    setResult(r.ok ? `Lien famille généré: ${d.magicLink}` : (d.error ?? 'Erreur'));
  }
  return (
    <main>
      <h1 className="text-2xl font-semibold">Consentement famille / ayant droit</h1>
      <p className="mt-2 text-sm text-muted-foreground">Crée une demande de consentement pour un professeur/élève décédé (R-C05).</p>
      <form onSubmit={submit} className="mt-6 max-w-xl space-y-3 rounded-xl border bg-card p-4">
        <select value={form.targetType} onChange={(e) => setForm({ ...form, targetType: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm">
          <option value="TEACHER">Professeur</option>
          <option value="STUDENT">Élève</option>
        </select>
        <input value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} placeholder="ID professeur (si applicable)" className="w-full rounded-md border px-3 py-2 text-sm" />
        <input value={form.familyName} onChange={(e) => setForm({ ...form, familyName: e.target.value })} placeholder="Nom du contact famille" className="w-full rounded-md border px-3 py-2 text-sm" required />
        <input value={form.familyEmail} onChange={(e) => setForm({ ...form, familyEmail: e.target.value })} placeholder="Email famille" type="email" className="w-full rounded-md border px-3 py-2 text-sm" required />
        <input value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="Lien de parenté" className="w-full rounded-md border px-3 py-2 text-sm" required />
        <button className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground" type="submit">Générer le lien</button>
      </form>
      {result && <div className="mt-4 rounded-md border bg-muted p-3 text-sm break-all">{result}</div>}
    </main>
  );
}
