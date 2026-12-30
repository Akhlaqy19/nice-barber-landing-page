/**
 * خواندن و اعتبارسنجی متغیرهای محیطی در یک نقطهٔ واحد.
 * اگر کانفیگ ناقص باشد، همان اول که کد اجرا می‌شود خطا می‌دهد
 * (به‌جای اینکه وسط کار بنشیند و دیباگ کنیم).
 */

function trimmed(name: string, fallback = ""): string {
  return (process.env[name] ?? fallback).trim();
}

export const env = {
  get sessionSecret() {
    const value = process.env.SESSION_SECRET;
    if (value && value.length >= 16) return value;
    // در production هرگز نباید با کلید حدس‌زدنی امضا کرد.
    if (process.env.NODE_ENV === "production") {
      throw new Error("متغیر محیطی SESSION_SECRET در محیط production باید تنظیم شود.");
    }
    return "dev-only-insecure-session-secret";
  },
  get smsProvider() {
    return (process.env.SMS_PROVIDER ?? "mock") as "mock" | "kavenegar" | "melipayamak" | "custom";
  },
  get smsApiKey() {
    return process.env.SMS_API_KEY ?? "";
  },
  get smsSenderLine() {
    return process.env.SMS_SENDER_LINE ?? "";
  },
  get smsEndpoint() {
    return trimmed("SMS_ENDPOINT");
  },

  /* ───────────────────────── بله (سرویس سفیر) ───────────────────────── */
  /** کلید دسترسی سرویس سفیر بله (api-access-key) — ارسال مستقیم به هر شماره. */
  get baleSafirApiKey() {
    return trimmed("BALE_SAFIR_API_KEY");
  },
  /** شناسهٔ عددی بازوی فرستنده در سفیر (bot_id). */
  get baleSafirBotId() {
    return trimmed("BALE_SAFIR_BOT_ID");
  },
  get baleSafirApiBase() {
    return trimmed("BALE_SAFIR_API_BASE", "https://safir.bale.ai").replace(/\/+$/, "");
  },
  /** آیا سرویس سفیر کامل تنظیم شده است؟ (کلید + شناسهٔ عددی بازو) */
  get baleSafirConfigured() {
    return Boolean(this.baleSafirApiKey) && /^\d+$/.test(this.baleSafirBotId);
  },

  /* ───────────────────────── بله (Bot API) ───────────────────────── */
  get baleApiToken() {
    return trimmed("BALE_API_TOKEN");
  },
  get baleApiBase() {
    return trimmed("BALE_API_BASE", "https://tapi.bale.ai").replace(/\/+$/, "");
  },
  /** محافظت از وب‌هوک؛ اگر ست شود، درخواست‌ها باید secret را همراه داشته باشند. */
  get baleWebhookSecret() {
    return trimmed("BALE_WEBHOOK_SECRET");
  },
  /**
   * پولینگ طولانی برای دریافت پیام‌های ربات.
   * روی Vercel (serverless) پیش‌فرض خاموش است؛ آنجا باید webhook تنظیم شود.
   */
  get balePolling() {
    const raw = process.env.BALE_POLLING?.trim().toLowerCase();
    if (raw === "true" || raw === "1") return true;
    if (raw === "false" || raw === "0") return false;
    return !process.env.VERCEL;
  },

  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
} as const;
