import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
export const R2_BUCKET = process.env.R2_BUCKET_NAME ?? 'lycena-media';

export const r2 = new S3Client({
  region: 'auto',
  endpoint: R2_ACCOUNT_ID ? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : undefined,
  credentials: R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY
    ? { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY }
    : undefined,
});

export async function getSignedUploadUrl(params: { key: string; contentType: string; expiresIn?: number }) {
  const cmd = new PutObjectCommand({ Bucket: R2_BUCKET, Key: params.key, ContentType: params.contentType });
  return getSignedUrl(r2, cmd, { expiresIn: params.expiresIn ?? 300 });
}

export async function getSignedDownloadUrl(params: { key: string; expiresIn?: number }) {
  const cmd = new GetObjectCommand({ Bucket: R2_BUCKET, Key: params.key });
  return getSignedUrl(r2, cmd, { expiresIn: params.expiresIn ?? 300 });
}

export async function deleteObject(key: string) {
  await r2.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
}

export function publicMediaUrl(key: string) {
  const base = process.env.R2_PUBLIC_BASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, '')}/${key}`;
}
