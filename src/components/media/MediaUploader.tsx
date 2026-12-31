'use client';
import { useState } from 'react';

async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  const img = document.createElement('img');
  const url = URL.createObjectURL(file);
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const ratio = Math.min(1920 / img.width, 1920 / img.height, 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * ratio);
  canvas.height = Math.round(img.height * ratio);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.85));
  URL.revokeObjectURL(url);
  return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
}

export function MediaUploader({ classId, onDone }: { classId: string; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File) {
    setError(null); setBusy(true); setProgress(10);
    try {
      const isVideo = file.type.startsWith('video/');
      if (isVideo && file.size > 50 * 1024 * 1024) throw new Error('Vidéo trop volumineuse (max 50MB).');
      const prepared = isVideo ? file : await compressImage(file);
      setProgress(25);
      const intentRes = await fetch('/api/media/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classId, type: isVideo ? 'VIDEO' : 'PHOTO', fileName: prepared.name, contentType: prepared.type, sizeBytes: prepared.size }) });
      const intent = await intentRes.json();
      if (!intentRes.ok) throw new Error(intent.error ?? 'Upload intent failed');
      setProgress(50);
      const put = await fetch(intent.uploadUrl, { method: 'PUT', headers: { 'Content-Type': prepared.type }, body: prepared });
      if (!put.ok) throw new Error('Upload R2 échoué');
      setProgress(80);
      const fin = await fetch(`/api/media/${intent.mediaId}/finalize`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      const finData = await fin.json();
      if (!fin.ok) throw new Error(finData.error ?? 'Finalize failed');
      setProgress(100);
      onDone?.();
    } catch (e: any) { setError(e.message ?? 'Erreur upload'); }
    finally { setBusy(false); setTimeout(() => setProgress(0), 800); }
  }

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="font-medium">Ajouter un média</div>
      <p className="mt-1 text-xs text-muted-foreground">Photo (compressée côté client) ou vidéo (max 50MB). Consentement et modération appliqués.</p>
      <input type="file" accept="image/*,video/mp4,video/webm" disabled={busy} className="mt-3 block w-full text-sm" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); }} />
      {busy && <div className="mt-3 h-2 overflow-hidden rounded bg-muted"><div className="h-full bg-primary" style={{ width: `${progress}%` }} /></div>}
      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
    </div>
  );
}
