import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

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
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, fileName), buffer);

  return {
    url: `/uploads/${fileName}`,
    fileName,
    type: isImage ? 'IMAGE' : 'DOCUMENT',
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
