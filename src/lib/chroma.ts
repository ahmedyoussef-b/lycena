/**
 * ChromaDB client (D-19).
 * MVP: HTTP client wrapper with safe fallback when CHROMA_URL is not configured.
 * TODO: replace with official chromadb client when wiring real embeddings.
 */

const CHROMA_URL = process.env.CHROMA_URL;
const CHROMA_AUTH_TOKEN = process.env.CHROMA_AUTH_TOKEN;

type ChromaMetadata = Record<string, string | number | boolean | null>;

async function chromaFetch(path: string, init?: RequestInit) {
  if (!CHROMA_URL) throw new Error('CHROMA_NOT_CONFIGURED');
  const res = await fetch(`${CHROMA_URL.replace(/\/$/, '')}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(CHROMA_AUTH_TOKEN ? { Authorization: `Bearer ${CHROMA_AUTH_TOKEN}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`CHROMA_ERROR:${res.status}:${await res.text()}`);
  return res.json();
}

export async function upsertEmbedding(params: {
  collection: string;
  id: string;
  embedding: number[];
  metadata?: ChromaMetadata;
  document?: string;
}) {
  if (!CHROMA_URL) {
    console.warn('[chroma] skipped upsert (not configured)', { collection: params.collection, id: params.id });
    return { skipped: true as const };
  }
  // API shape depends on Chroma deployment/version; adjust in integration phase.
  await chromaFetch(`/api/v1/collections/${encodeURIComponent(params.collection)}/upsert`, {
    method: 'POST',
    body: JSON.stringify({
      ids: [params.id],
      embeddings: [params.embedding],
      metadatas: [params.metadata ?? {}],
      documents: [params.document ? [params.document] : undefined],
    }),
  });
  return { skipped: false as const };
}

export async function queryEmbeddings(params: {
  collection: string;
  queryEmbedding: number[];
  nResults?: number;
  where?: ChromaMetadata;
}) {
  if (!CHROMA_URL) return { skipped: true as const, ids: [] as string[] };
  return chromaFetch(`/api/v1/collections/${encodeURIComponent(params.collection)}/query`, {
    method: 'POST',
    body: JSON.stringify({
      query_embeddings: [params.queryEmbedding],
      n_results: params.nResults ?? 10,
      where: params.where,
    }),
  });
}
