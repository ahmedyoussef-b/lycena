'use client';

import { useEffect, useState } from 'react';

type ConsentType = 'IMAGE_RECONSTITUTION' | 'VIDEO_RECONSTITUTION' | 'PUBLIC_WALL' | 'SCHOOL_WALL';
type ConsentStatus = 'PENDING' | 'CONSENTED' | 'REFUSED' | 'REVOKED' | 'DECEASED_FAMILY_CONSENTED' | 'DECEASED_NO_CONSENT' | 'UNREACHABLE';

const LABELS: Record<ConsentType, { title: string; desc: string }> = {
  IMAGE_RECONSTITUTION: { title: 'Photo de classe reconstituée', desc: "J'accepte que mon image soit utilisée dans la photo de classe reconstituée." },
  VIDEO_RECONSTITUTION: { title: 'Vidéo souvenir', desc: "J'accepte que mon image soit utilisée dans la vidéo souvenir (animation légère, sans deepfake)." },
  PUBLIC_WALL: { title: 'Mur public de ma classe', desc: "J'accepte que mes contenus soient visibles sur le mur public de ma classe." },
  SCHOOL_WALL: { title: 'Mur lycée', desc: "J'accepte que mes contenus soient visibles sur le mur du lycée." },
};

export default function ConsentsPage() {
  const [items, setItems] = useState<Array<{ type: ConsentType; status: ConsentStatus }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/consents');
    if (!res.ok) { setError('Impossible de charger les consentements.'); setLoading(false); return; }
    const data = await res.json();
    setItems(data.items ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function act(type: ConsentType, action: 'GRANT' | 'REFUSE' | 'REVOKE') {
    setError(null);
    const res = await fetch('/api/consents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, action }) });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? 'Action refusée.');
      return;
    }
    await load();
  }

  const statusFor = (type: ConsentType) => items.find((i) => i.type === type)?.status ?? 'PENDING';

  return (
    <main>
      <h1 className="text-3xl font-semibold">Mes consentements</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Chaque consentement est séparé, opt-in, révocable et tracé. Un refus est définitif pour éviter toute réutilisation non souhaitée.
      </p>
      {error && <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="mt-8 space-y-4">
        {(Object.keys(LABELS) as ConsentType[]).map((type) => {
          const status = statusFor(type);
          return (
            <div key={type} className="rounded-xl border bg-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-medium">{LABELS[type].title}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{LABELS[type].desc}</div>
                  <div className="mt-2 text-xs">Statut : <span className="font-medium">{status}</span></div>
                </div>
                <div className="flex gap-2">
                  <button disabled={loading} onClick={() => act(type, 'GRANT')} className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground disabled:opacity-50">Accepter</button>
                  <button disabled={loading} onClick={() => act(type, 'REFUSE')} className="rounded-md border px-3 py-2 text-xs disabled:opacity-50">Refuser</button>
                  <button disabled={loading} onClick={() => act(type, 'REVOKE')} className="rounded-md border px-3 py-2 text-xs disabled:opacity-50">Révoquer</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
