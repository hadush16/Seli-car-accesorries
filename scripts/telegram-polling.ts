/**
 * Local Telegram Bot Long-Polling Runner (optional).
 * Use when testing with a real @BotFather TELEGRAM_BOT_TOKEN on localhost without HTTPS webhooks:
 *   npm.cmd run bot:dev
 */
import { processTelegramUpdate, type TelegramUpdate } from '../src/lib/telegram/router';

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('❌ TELEGRAM_BOT_TOKEN is not set in .env.');
  console.error('   Add your @BotFather token to .env, or test inside /admin/telegram Simulator.');
  process.exit(1);
}

let offset = 0;

async function poll() {
  console.log('🤖 ApexDrive Telegram Bot polling started...');
  while (true) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`
      );
      const data = (await res.json()) as { ok: boolean; result?: TelegramUpdate[] };
      if (data.ok && Array.isArray(data.result)) {
        for (const upd of data.result) {
          offset = Number(upd.update_id) + 1;
          await processTelegramUpdate(upd);
        }
      }
    } catch (err) {
      console.error('[polling error]', err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

poll();
