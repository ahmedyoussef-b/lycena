/**
 * Reconstitution generation (D-18).
 * MVP default: mock (placeholder output). No deepfake, no voice synthesis, no lip-sync.
 */

export type ReconstitutionInput = {
  classId: string;
  type: 'PHOTO' | 'VIDEO_SOUVENIR';
  includedParticipantIds: string[]; // users/teachers already filtered by consent
  teacherIds: string[];
};

export type ReconstitutionOutput = {
  outputKey: string;
  thumbnailKey?: string;
  mimeType: string;
  mode: 'mock' | 'replicate' | 'local';
  metadata: Record<string, unknown>;
};

export function isEligibleForReconstitution(user: { isDeleted?: boolean; excludedFromReconstitution?: boolean } | null | undefined) {
  if (!user) return false;
  return !user.isDeleted && !user.excludedFromReconstitution;
}

export async function generateReconstitution(input: ReconstitutionInput): Promise<ReconstitutionOutput> {
  const mode = (process.env.RECONSTITUTION_MODE ?? 'mock') as 'mock' | 'replicate' | 'local';

  if (mode === 'mock') {
    // TODO: create a real placeholder asset and upload to R2.
    return {
      outputKey: `reconstitutions/${input.classId}/mock-${Date.now()}.txt`,
      mimeType: 'text/plain',
      mode,
      metadata: {
        note: 'Mock reconstitution output. Replace with image composition pipeline.',
        includedCount: input.includedParticipantIds.length,
        teacherCount: input.teacherIds.length,
        type: input.type,
      },
    };
  }

  if (mode === 'replicate') {
    // TODO: call Replicate (Stable Diffusion / Flux) with strict consent-filtered inputs.
    throw new Error('RECONSTITUTION_REPLICATE_NOT_IMPLEMENTED');
  }

  // TODO: local generation pipeline.
  throw new Error('RECONSTITUTION_LOCAL_NOT_IMPLEMENTED');
}
