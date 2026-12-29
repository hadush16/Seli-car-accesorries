import crypto from 'crypto';
import path from 'path';
import { db } from './db';

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const ALLOWED_DOC_TYPES: Record<string, string> = {
  ...ALLOWED_IMAGE_TYPES,
  'application/pdf': '.pdf',
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_DOC_SIZE = 10 * 1024 * 1024; // 10MB for PDF technical datasheets

/**
 * Serverless-safe media storage backed by Prisma MediaAsset.
 * Persists images & PDFs cleanly on both local SQLite and Vercel PostgreSQL.
 */
export async function saveUploadedFile(
  buffer: Buffer,
  mimeType: string,
  allowDocuments = false
): Promise<{ url: string; fileName: string; type: 'IMAGE' | 'DOCUMENT' }> {
  const allowed = allowDocuments ? ALLOWED_DOC_TYPES : ALLOWED_IMAGE_TYPES;
  const ext = allowed[mimeType];
  if (!ext) {
    throw new Error(`Unsupported file type: ${mimeType}`);
  }

  const isImage = Boolean(ALLOWED_IMAGE_TYPES[mimeType]);
  const limit = isImage ? MAX_IMAGE_SIZE : MAX_DOC_SIZE;
  if (buffer.byteLength > limit) {
    throw new Error(isImage ? 'Image exceeds 5MB limit' : 'Document exceeds 10MB limit');
  }

  const fileName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  const assetType = isImage ? 'IMAGE' : 'DOCUMENT';

  const asset = await db.mediaAsset.create({
    data: {
      fileName,
      mimeType,
      type: assetType,
      dataBase64: buffer.toString('base64'),
      sizeBytes: buffer.byteLength,
    },
    select: { id: true, fileName: true, type: true },
  });

  return {
    url: `/api/media/${asset.id}`,
    fileName: asset.fileName,
    type: asset.type === 'DOCUMENT' ? 'DOCUMENT' : 'IMAGE',
  };
}

export async function saveTelegramFileById(fileId: string): Promise<{
  url: string;
  type: 'IMAGE' | 'DOCUMENT';
} | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;

  try {
    const infoRes = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`
    );
    const info = (await infoRes.json()) as {
      ok: boolean;
      result?: { file_path?: string; file_size?: number };
    };
    if (!info.ok || !info.result?.file_path) return null;

    const dlRes = await fetch(
      `https://api.telegram.org/file/bot${token}/${info.result.file_path}`
    );
    if (!dlRes.ok) return null;

    const arrayBuf = await dlRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const ext = path.extname(info.result.file_path).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.pdf': 'application/pdf',
    };
    const mime = mimeMap[ext] ?? 'image/jpeg';
    const saved = await saveUploadedFile(buffer, mime, true);
    return { url: saved.url, type: saved.type };
  } catch {
    return null;
  }
}
