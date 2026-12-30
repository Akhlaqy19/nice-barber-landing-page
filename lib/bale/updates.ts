import { sendBaleChatMessage } from "@/lib/bale/api";
import { upsertBaleChatId } from "@/lib/bale/mapping";
import { normalizePhone } from "@/lib/phone";

/**
 * پردازش مشترک آپدیت‌های بله — هم وب‌هوک و هم Poller از همین تابع استفاده می‌کنند
 * تا رفتار ربات در هر دو حالت یکسان باشد.
 */

export interface BaleContact {
  phone_number?: string;
  first_name?: string;
  last_name?: string;
  user_id?: number;
}

export interface BaleMessage {
  message_id?: number;
  from?: { id?: number; is_bot?: boolean; first_name?: string; username?: string };
  chat?: { id?: number; type?: string };
  date?: number;
  text?: string;
  contact?: BaleContact;
}

export interface BaleUpdate {
  update_id?: number;
  message?: BaleMessage;
  edited_message?: BaleMessage;
  callback_query?: unknown;
}

const CONTACT_KEYBOARD = {
  keyboard: [[{ text: "📱 ارسال شماره موبایل", request_contact: true }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};

const REMOVE_KEYBOARD = { remove_keyboard: true };

async function reply(chatId: number, text: string, extra?: Record<string, unknown>): Promise<void> {
  try {
    const response = await sendBaleChatMessage(chatId, text, extra);
    if (response.ok === false) {
      console.error(`[bale] reply to chat ${chatId} failed: ${response.description ?? "unknown error"}`);
    }
  } catch (error) {
    console.error(
      `[bale] reply to chat ${chatId} failed:`,
      error instanceof Error ? error.message : error,
    );
  }
}

/**
 * پردازش یک آپدیت بله:
 *  - اگر کاربر شماره‌اش را با دکمهٔ «ارسال شماره موبایل» فرستاد، نگاشت شماره ← chat_id ذخیره می‌شود.
 *  - در غیر این صورت با پیام راهنما و دکمهٔ ارسال شماره پاسخ داده می‌شود.
 */
export async function handleBaleUpdate(update: BaleUpdate): Promise<void> {
  const message = update.message;
  if (!message) return;

  const chatId = message.chat?.id;
  if (chatId === undefined || chatId === null) return;

  const contact = message.contact;

  if (contact?.phone_number) {
    const fromId = message.from?.id;
    // در تلگرام/بله وقتی شماره با دکمهٔ request_contact فرستاده می‌شود،
    // contact.user_id برابر شناسهٔ خود فرستنده است. اگر کاربر کانتکت شخص دیگری
    // را فوروارد کند، این بررسی جلوی پیوند شمارهٔ غریبه به چت را می‌گیرد.
    if (
      contact.user_id !== undefined &&
      contact.user_id !== null &&
      fromId !== undefined &&
      fromId !== null &&
      String(contact.user_id) !== String(fromId)
    ) {
      await reply(
        chatId,
        "لطفاً فقط شمارهٔ تلفن خودتان را با دکمهٔ زیر ارسال کنید.",
        { reply_markup: CONTACT_KEYBOARD },
      );
      return;
    }

    const phone = normalizePhone(contact.phone_number);
    if (!phone) {
      await reply(
        chatId,
        "❌ شمارهٔ ارسال‌شده معتبر نیست. لطفاً دوباره با دکمهٔ زیر شمارهٔ موبایل خود را ارسال کنید.",
        { reply_markup: CONTACT_KEYBOARD },
      );
      return;
    }

    await upsertBaleChatId(phone, BigInt(chatId));
    console.info(`[bale] chat ${chatId} linked to ${phone}`);
    await reply(
      chatId,
      "✅ شمارهٔ شما با موفقیت ثبت شد.\nحالا می‌توانید در سایت با گزینهٔ «بله» کد تأیید دریافت کنید.",
      { reply_markup: REMOVE_KEYBOARD },
    );
    return;
  }

  const text = typeof message.text === "string" ? message.text.trim() : "";

  if (text.startsWith("/start")) {
    await reply(
      chatId,
      "سلام! 👋\nبرای فعال‌سازی دریافت کد تأیید از طریق بله، لطفاً با دکمهٔ زیر شمارهٔ موبایل خود را ارسال کنید.",
      { reply_markup: CONTACT_KEYBOARD },
    );
    return;
  }

  // هر پیام متنی دیگر (مثل /help یا سلام) → راهنما + دکمهٔ ارسال شماره
  if (text) {
    await reply(
      chatId,
      "برای دریافت کد تأیید از سایت، لطفاً شمارهٔ موبایل خود را با دکمهٔ زیر ارسال کنید.",
      { reply_markup: CONTACT_KEYBOARD },
    );
  }
}
