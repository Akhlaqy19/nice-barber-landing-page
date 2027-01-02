import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { deleteBaleChatId, getBaleChatId } from "@/lib/bale/mapping";
import { normalizePhone, toBalePhone } from "@/lib/phone";

/**
 * لایهٔ ارسال پیامک / پیام بله.
 *
 * دو کانال داریم:
 *  - `sms`  → پیامک متنی به شمارهٔ تلفن (کاوه‌نگار، ملی‌پیامک، سرویس سفارشی، mock)
 *  - `bale` → ارسال به پیام‌رسان «بله» با همان شمارهٔ تلفن
 *
 * برای کانال بله دو مسیر پشتیبانی می‌شود:
 *  1) سرویس «سفیر» بله (`BALE_SAFIR_API_KEY` + `BALE_SAFIR_BOT_ID`):
 *     ارسال مستقیم به هر شماره‌ای که در بله حساب دارد؛ بدون نیاز به استارت قبلی ربات.
 *  2) Bot API (`BALE_API_TOKEN`): فقط برای شماره‌هایی که قبلاً ربات را استارت کرده و
 *     شماره‌شان را ارسال کرده‌اند (نگاشت در جدول BaleChatMapping ذخیره می‌شود).
 *
 * اگر هیچ‌کدام تنظیم نشده باشد، در توسعه mock و در production با خطای پیکربندی پاسخ داده می‌شود.
 */
export type SmsChannel = "sms" | "bale";

export interface SmsSendInput {
  to: string;
  text: string;
  /** کد یک‌بارمصرف؛ سرویس سفیر بله برای آن پیام OTP ویژه می‌فرستد. */
  otp?: string;
}

export interface SmsProvider {
  readonly name: string;
  readonly channel: SmsChannel;
  send(input: SmsSendInput): Promise<{ ok: true; providerId?: string }>;
}

/** خطای قابل‌نمایش ارسال پیام با کد مشخص (route کد را به پاسخ API منتقل می‌کند). */
export class SmsProviderError extends Error {
  constructor(
    readonly code: string,
    readonly userMessage: string,
    readonly detail?: string,
  ) {
    super(userMessage);
    this.name = "SmsProviderError";
  }
}

/** ارائه‌دهندهٔ نمایشی: پیام را در کنسول سرور چاپ می‌کند. برای توسعه و دمو. */
class MockSmsProvider implements SmsProvider {
  readonly name = "mock";
  readonly channel: SmsChannel;

  constructor(channel: SmsChannel = "sms") {
    this.channel = channel;
  }

  async send({ to, text }: SmsSendInput) {
    console.info(`[sms:mock:${this.channel}] به ${to} → ${text}`);
    return { ok: true as const, providerId: "mock" };
  }
}

/** کاوه‌نگار — پیامک تأییدشده. */
class KavenegarSmsProvider implements SmsProvider {
  readonly name = "kavenegar";
  readonly channel = "sms" as const;

  constructor(
    private readonly apiKey: string,
    private readonly senderLine: string,
  ) {}

  async send({ to, text }: SmsSendInput) {
    const url = `https://api.kavenegar.com/v1/${this.apiKey}/sms/send.json`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ receptor: to.replace(/^\+98/, "0"), sender: this.senderLine, message: text }),
    });
    if (!response.ok) {
      throw new Error(`کاوه‌نگار: خطای ${response.status}`);
    }
    const body = (await response.json()) as { return?: { status: number; message: string } };
    if (body.return?.status !== 200) {
      throw new Error(`کاوه‌نگار: ${body.return?.message ?? "خطای نامشخص"}`);
    }
    return { ok: true as const, providerId: body.return.message };
  }
}

/** ملی‌پیامک (melipayamak) — endpoint عمومی REST. */
class MelipayamakSmsProvider implements SmsProvider {
  readonly name = "melipayamak";
  readonly channel = "sms" as const;

  constructor(
    private readonly apiKey: string,
    private readonly senderLine: string,
  ) {}

  async send({ to, text }: SmsSendInput) {
    const url = `https://rest.payamak-panel.com/api/SendSMS/SendSMS`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        username: this.apiKey,
        password: this.apiKey,
        to: to.replace(/^\+98/, "0"),
        from: this.senderLine,
        text,
        isFlash: false,
      }),
    });
    if (!response.ok) throw new Error(`ملی‌پیامک: خطای ${response.status}`);
    const body = (await response.json()) as { value?: boolean; retmessage?: string };
    if (body.value !== true) throw new Error(`ملی‌پیامک: ${body.retmessage ?? "خطا"}`);
    return { ok: true as const };
  }
}

/** ارائه‌دهندهٔ سفارشی؛ آدرس endpoint را مستقیم در env قرار می‌دهید. */
class CustomSmsProvider implements SmsProvider {
  readonly name = "custom";
  readonly channel = "sms" as const;

  constructor(private readonly endpoint: string) {}

  async send({ to, text }: SmsSendInput) {
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.smsApiKey ? { Authorization: `Bearer ${env.smsApiKey}` } : {}),
      },
      body: JSON.stringify({ to, text, from: env.smsSenderLine }),
    });
    if (!response.ok) throw new Error(`سرویس پیامک: خطای ${response.status}`);
    return { ok: true as const };
  }
}

/* ─────────────────────── بله — سرویس سفیر (ارسال با شماره) ─────────────────────── */

interface SafirErrorInfo {
  phone_number?: string;
  code?: number;
  description?: string;
}

interface SafirSendResponse {
  message_id?: string | number;
  error_data?: SafirErrorInfo[] | null;
  error?: string;
  message?: string;
  description?: string;
}

/** کدهای خطای سرویس سفیر بله (طبق مستندات رسمی). */
const SAFIR_ERRORS: Record<number, { code: string; message: string }> = {
  2: { code: "BALE_PROVIDER_ERROR", message: "خطای داخلی سرویس بله. لطفاً کمی بعد دوباره تلاش کنید." },
  3: { code: "BALE_RATE_LIMITED", message: "تعداد پیام‌های بله بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
  4: { code: "BALE_PROVIDER_ERROR", message: "درخواست ارسال پیام بله نامعتبر بود. لطفاً با پیامک تلاش کنید." },
  8: { code: "BALE_INVALID_PHONE", message: "شمارهٔ واردشده برای ارسال در بله معتبر نیست." },
  17: {
    code: "BALE_NOT_REGISTERED",
    message: "این شماره در پیام‌رسان بله حساب ندارد. لطفاً کد را با پیامک دریافت کنید.",
  },
  20: {
    code: "BALE_PAYMENT_REQUIRED",
    message: "اعتبار سرویس پیام بله کافی نیست. لطفاً کد را با پیامک دریافت کنید.",
  },
  21: {
    code: "BALE_CONTACT_LIMIT",
    message: "محدودیت تعداد مخاطبین سرویس بله تکمیل شده است. لطفاً کد را با پیامک دریافت کنید.",
  },
};

/**
 * سفیر بله — ارسال پیام به هر شمارهٔ موبایل که در بله حساب دارد.
 * مستندات: https://docs.bale.ai/safir
 */
class BaleSafirSmsProvider implements SmsProvider {
  readonly name = "bale-safir";
  readonly channel = "bale" as const;

  constructor(
    private readonly apiKey: string,
    private readonly botId: number,
    private readonly baseUrl: string,
  ) {}

  async send({ to, text, otp }: SmsSendInput) {
    // سفیر فقط شماره به شکل 98XXXXXXXXXX (بدون +) را می‌پذیرد.
    const phoneNumber = toBalePhone(to);
    if (!phoneNumber) {
      throw new SmsProviderError("BALE_INVALID_PHONE", "شمارهٔ موبایل معتبر نیست.", `invalid phone: ${to}`);
    }

    const payload = {
      request_id: randomUUID(),
      bot_id: this.botId,
      phone_number: phoneNumber,
      message_data: otp ? { otp_message: { otp } } : { message: { text } },
    };

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/v3/send_message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "api-access-key": this.apiKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
    } catch (error) {
      throw new SmsProviderError(
        "BALE_PROVIDER_ERROR",
        "ارتباط با سرویس بله برقرار نشد. لطفاً کمی بعد دوباره تلاش کنید.",
        `safir network error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    const body = (await response.json().catch(() => null)) as SafirSendResponse | null;

    const firstError =
      Array.isArray(body?.error_data) && body.error_data.length > 0 ? body.error_data[0] : null;

    if (firstError) {
      const mapped =
        typeof firstError.code === "number" ? SAFIR_ERRORS[firstError.code] : undefined;
      const fallback = {
        code: "BALE_PROVIDER_ERROR",
        message: "ارسال پیام در بله انجام نشد. لطفاً کمی بعد یا با پیامک دوباره تلاش کنید.",
      };
      const result = mapped ?? fallback;
      throw new SmsProviderError(
        result.code,
        result.message,
        `safir error ${firstError.code ?? "?"}: ${firstError.description ?? "no description"} (phone ${phoneNumber})`,
      );
    }

    if (!response.ok || !body || body.message_id === undefined || body.message_id === null) {
      const desc =
        body?.description ??
        body?.message ??
        body?.error ??
        `HTTP ${response.status}`;
      throw new SmsProviderError(
        "BALE_PROVIDER_ERROR",
        "ارسال پیام در بله انجام نشد. لطفاً کمی بعد یا با پیامک دوباره تلاش کنید.",
        `safir unexpected response (HTTP ${response.status}): ${desc}`,
      );
    }

    return { ok: true as const, providerId: String(body.message_id) };
  }
}

/* ─────────────────────── بله — Bot API (ارسال با chat_id) ─────────────────────── */

/**
 * بله — پیام‌رسان داخلی با Bot API سازگار با Telegram.
 * این مسیر فقط برای شماره‌هایی کار می‌کند که قبلاً ربات را استارت کرده و شماره‌شان را
 * ارسال کرده‌اند تا chat_id آن‌ها در جدول BaleChatMapping ذخیره شود.
 * برای پوشش «هر شمارهٔ ورودی» از سرویس سفیر بالا استفاده کنید.
 */
class BaleBotSmsProvider implements SmsProvider {
  readonly name = "bale-bot";
  readonly channel = "bale" as const;

  constructor(
    private readonly apiToken: string,
    private readonly baseUrl: string,
  ) {}

  async send({ to, text }: SmsSendInput) {
    const phone = normalizePhone(to);
    if (!phone) {
      throw new SmsProviderError("BALE_INVALID_PHONE", "شمارهٔ موبایل معتبر نیست.", `invalid phone: ${to}`);
    }

    const chatId = await getBaleChatId(phone);
    if (chatId === null) {
      throw new SmsProviderError(
        "BALE_NOT_LINKED",
        "برای دریافت کد از بله، اول باید ربات بله را باز کنید و شماره‌تان را ارسال کنید؛ یا کد را با پیامک بگیرید.",
        `no bale chat mapping for ${phone}`,
      );
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/bot${this.apiToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ chat_id: chatId.toString(), text }),
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
    } catch (error) {
      throw new SmsProviderError(
        "BALE_PROVIDER_ERROR",
        "ارتباط با سرویس بله برقرار نشد. لطفاً کمی بعد دوباره تلاش کنید.",
        `bale bot network error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    const body = (await response.json().catch(() => null)) as
      | { ok?: boolean; result?: { message_id?: number }; description?: string }
      | null;

    if (!response.ok || body?.ok !== true) {
      const desc = body?.description ?? `HTTP ${response.status}`;
      const lower = desc.toLowerCase();

      if (
        lower.includes("chat not found") ||
        lower.includes("no such group or user") ||
        lower.includes("user not found")
      ) {
        // نگاشت قدیمی/نامعتبر است؛ حذف می‌شود تا کاربر بتواند دوباره پیوند بزند.
        await deleteBaleChatId(phone).catch(() => undefined);
        throw new SmsProviderError(
          "BALE_NOT_LINKED",
          "اتصال شما به ربات بله پیدا نشد. لطفاً دوباره ربات را باز کنید و شماره‌تان را ارسال کنید؛ یا کد را با پیامک بگیرید.",
          `bale bot error: ${desc}`,
        );
      }

      if (lower.includes("blocked") || lower.includes("forbidden")) {
        throw new SmsProviderError(
          "BALE_NOT_LINKED",
          "ربات بله توسط شما مسدود شده است. لطفاً ربات را آنبلاک کنید و دوباره شماره‌تان را ارسال کنید؛ یا کد را با پیامک بگیرید.",
          `bale bot error: ${desc}`,
        );
      }

      throw new SmsProviderError(
        "BALE_PROVIDER_ERROR",
        "ارسال پیام در بله انجام نشد. لطفاً کمی بعد یا با پیامک دوباره تلاش کنید.",
        `bale bot error: ${desc}`,
      );
    }

    return {
      ok: true as const,
      providerId: body.result?.message_id ? String(body.result.message_id) : undefined,
    };
  }
}

/** ساخت ارائه‌دهندهٔ فعال برای کانال درخواستی. */
export function createSmsProvider(channel: SmsChannel = "sms"): SmsProvider {
  if (channel === "bale") {
    if (env.baleSafirApiKey && !env.baleSafirConfigured) {
      console.warn(
        "[sms] BALE_SAFIR_API_KEY ست شده ولی BALE_SAFIR_BOT_ID عددی معتبر نیست؛ سرویس سفیر بله غیرفعال است.",
      );
    }

    if (env.baleSafirConfigured) {
      const botId = Number(env.baleSafirBotId);
      if (Number.isSafeInteger(botId) && botId > 0) {
        return new BaleSafirSmsProvider(env.baleSafirApiKey, botId, env.baleSafirApiBase);
      }
      console.warn("[sms] BALE_SAFIR_BOT_ID خارج از محدودهٔ مجاز است؛ سرویس سفیر بله نادیده گرفته شد.");
    }

    if (env.baleApiToken) {
      return new BaleBotSmsProvider(env.baleApiToken, env.baleApiBase);
    }

    // بدون پیکربندی: در توسعه mock می‌شود؛ در production این حالت را route رد می‌کند.
    return new MockSmsProvider("bale");
  }

  switch (env.smsProvider) {
    case "kavenegar":
      if (!env.smsApiKey) return new MockSmsProvider("sms");
      return new KavenegarSmsProvider(env.smsApiKey, env.smsSenderLine);
    case "melipayamak":
      if (!env.smsApiKey) return new MockSmsProvider("sms");
      return new MelipayamakSmsProvider(env.smsApiKey, env.smsSenderLine);
    case "custom": {
      const endpoint = env.smsEndpoint;
      if (!endpoint) return new MockSmsProvider("sms");
      return new CustomSmsProvider(endpoint);
    }
    case "mock":
    default:
      return new MockSmsProvider("sms");
  }
}
