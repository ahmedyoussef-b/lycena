/**
 * Face detection wrapper (D-17).
 * MVP default: mock mode (no GPU/server dependency).
 * local/api modes are TODOs to integrate InsightFace or an external service.
 */

export type DetectedFace = {
  bbox: { x: number; y: number; width: number; height: number };
  confidence: number;
  embeddingRef?: string;
};

export type FaceDetectionResult = {
  faces: DetectedFace[];
  mode: 'mock' | 'local' | 'api';
};

export async function detectFaces(_input: { imageUrl?: string; storageKey?: string }): Promise<FaceDetectionResult> {
  const mode = (process.env.FACE_DETECTION_MODE ?? 'mock') as 'mock' | 'local' | 'api';

  if (mode === 'mock') {
    // No-op: return no faces; UI can still allow manual tagging.
    return { faces: [], mode };
  }

  if (mode === 'local') {
    // TODO: call local InsightFace worker (Python subprocess / HTTP sidecar).
    throw new Error('FACE_DETECTION_LOCAL_NOT_IMPLEMENTED');
  }

  // TODO: call external API provider.
  throw new Error('FACE_DETECTION_API_NOT_IMPLEMENTED');
}
