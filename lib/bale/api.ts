import { env } from "@/lib/env";

/**
 * لایهٔ نازک برای فراخوانی Bot API بله (سازگار با Telegram Bot API).
 * همهٔ درخواست‌ها به‌صورت JSON POST به `{BALE_API_BASE}/bot{TOKEN}/{METHOD}` می‌روند.
 */

export interface BaleApiResponse<T = unknown> {
  ok?: boolean;
  result?: T;
  description?: string;
  error_code?: number;
}

export interface BaleUser {
  id?: number;
  is_bot?: boolean;
  first_name?: string;
  username?: string;
}

export interface BaleMessageResult {
  message_id?: number;
}

/** فراخوانی یک متد Bot API با مهلت مشخص؛ خطاهای شبکه به‌صورت Error پرتاب می‌شوند. */
export async function callBaleBot<T = unknown>(
  method: string,
  payload?: Record<string, unknown>,
  timeoutMs = 15_000,
): Promise<BaleApiResponse<T>> {
  const token = env.baleApiToken;
  if (!token) {
    return { ok: false, description: "توکن ربات بله تنظیم نشده است." };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${env.baleApiBase}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload ?? {}),
      signal: controller.signal,
      cache: "no-store",
    });

    const body = (await response.json().catch(() => null)) as BaleApiResponse<T> | null;
    if (!body || typeof body !== "object") {
      return {
        ok: false,
        description: `پاسخ نامعتبر از بله (HTTP ${response.status})`,
        error_code: response.status,
      };
    }
    if (!response.ok && body.ok !== false) {
      body.ok = false;
    }
    return body;
  } finally {
    clearTimeout(timer);
  }
}

/** ارسال پیام متنی به یک chat_id (در صورت نیاز با reply_markup). */
export function sendBaleChatMessage(
  chatId: string | number | bigint,
  text: string,
  extra?: Record<string, unknown>,
): Promise<BaleApiResponse<BaleMessageResult>> {
  return callBaleBot<BaleMessageResult>("sendMessage", {
    chat_id: chatId.toString(),
    text,
    ...extra,
  });
}

const globalForBale = globalThis as unknown as {
  __baleBotUsername?: { token: string; username: string | null };
};

/** نام کاربری ربات بله (برای ساخت لینک `https://ble.ir/<username>`)، با کش. */
export async function getBaleBotUsername(): Promise<string | null> {
  const token = env.baleApiToken;
  if (!token) return null;

  const cached = globalForBale.__baleBotUsername;
  if (cached && cached.token === token) return cached.username;

  try {
    const response = await callBaleBot<BaleUser>("getMe", undefined, 5_000);
    const username = response.ok && response.result?.username ? response.result.username : null;
    globalForBale.__baleBotUsername = { token, username };
    return username;
  } catch {
    return null;
  }
}

/** لینک باز کردن ربات در بله؛ اگر نام کاربری در دسترس نباشد null. */
export async function getBaleBotLink(): Promise<string | null> {
  const username = await getBaleBotUsername();
  return username ? `https://ble.ir/${encodeURIComponent(username)}` : null;
}
