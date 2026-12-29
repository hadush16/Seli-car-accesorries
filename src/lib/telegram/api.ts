export interface InlineButton {
  text: string;
  callback_data?: string;
  url?: string;
}

export interface CapturedTelegramMessage {
  chatId: string;
  text: string;
  buttons?: InlineButton[][];
  documentName?: string;
  documentContent?: string;
  photoUrl?: string;
  timestamp: string;
}

// Local message capture buffer so Simulator & E2E verification inspect exact bot responses
// even when TELEGRAM_BOT_TOKEN is not configured.
const globalForTg = globalThis as unknown as {
  tgCaptured?: CapturedTelegramMessage[];
};
const capturedBuffer = globalForTg.tgCaptured ?? [];
globalForTg.tgCaptured = capturedBuffer;

export function clearCapturedMessages() {
  capturedBuffer.length = 0;
}

export function getCapturedMessages(chatId?: string): CapturedTelegramMessage[] {
  if (!chatId) return [...capturedBuffer];
  return capturedBuffer.filter((m) => m.chatId === String(chatId));
}

export function isLiveTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_TOKEN.trim().length > 10);
}

function getApiBase(): string {
  return `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
  inlineKeyboard?: InlineButton[][]
): Promise<{ ok: boolean; live: boolean; error?: string }> {
  const cid = String(chatId);
  capturedBuffer.push({
    chatId: cid,
    text,
    buttons: inlineKeyboard,
    timestamp: new Date().toISOString(),
  });
  if (capturedBuffer.length > 200) capturedBuffer.splice(0, capturedBuffer.length - 200);

  if (!isLiveTelegramConfigured()) {
    return { ok: true, live: false };
  }

  try {
    const res = await fetch(`${getApiBase()}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cid,
        text,
        parse_mode: 'Markdown',
        reply_markup: inlineKeyboard ? { inline_keyboard: inlineKeyboard } : undefined,
      }),
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    return { ok: data.ok, live: true, error: data.description };
  } catch (err) {
    return { ok: false, live: true, error: String(err) };
  }
}

export async function sendTelegramDocument(
  chatId: string | number,
  filename: string,
  content: string,
  caption?: string
): Promise<{ ok: boolean; live: boolean; error?: string }> {
  const cid = String(chatId);
  capturedBuffer.push({
    chatId: cid,
    text: caption ?? `📄 Document: ${filename}`,
    documentName: filename,
    documentContent: content,
    timestamp: new Date().toISOString(),
  });

  if (!isLiveTelegramConfigured()) {
    return { ok: true, live: false };
  }

  try {
    const form = new FormData();
    form.append('chat_id', cid);
    if (caption) form.append('caption', caption);
    form.append('document', new Blob([content], { type: 'text/csv' }), filename);
    const res = await fetch(`${getApiBase()}/sendDocument`, {
      method: 'POST',
      body: form,
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    return { ok: data.ok, live: true, error: data.description };
  } catch (err) {
    return { ok: false, live: true, error: String(err) };
  }
}

export async function answerCallbackQuery(callbackQueryId: string, text?: string) {
  if (!isLiveTelegramConfigured()) return;
  try {
    await fetch(`${getApiBase()}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: callbackQueryId, text }),
    });
  } catch {
    // ignore network failure
  }
}

export async function setTelegramWebhook(url: string, secretToken: string) {
  if (!isLiveTelegramConfigured()) {
    return { ok: false, description: 'TELEGRAM_BOT_TOKEN is not configured in .env' };
  }
  const res = await fetch(`${getApiBase()}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url,
      secret_token: secretToken,
      allowed_updates: ['message', 'callback_query'],
    }),
  });
  return res.json();
}

export async function getTelegramWebhookInfo() {
  if (!isLiveTelegramConfigured()) {
    return { ok: false, description: 'TELEGRAM_BOT_TOKEN is not configured in .env' };
  }
  const res = await fetch(`${getApiBase()}/getWebhookInfo`);
  return res.json();
}

export async function getTelegramBotMe() {
  if (!isLiveTelegramConfigured()) return null;
  try {
    const res = await fetch(`${getApiBase()}/getMe`);
    const data = (await res.json()) as { ok: boolean; result?: { username: string; first_name: string; id: number } };
    return data.ok ? data.result ?? null : null;
  } catch {
    return null;
  }
}
