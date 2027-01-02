import { apiError, handleRouteError } from "@/lib/api/response";
import { otpRequestSchema } from "@/lib/api/schemas";
import { discardOtp, requestOtp } from "@/lib/auth/otp";
import { getBaleBotLink } from "@/lib/bale/api";
import { env } from "@/lib/env";
import { createSmsProvider, SmsProviderError } from "@/lib/sms/provider";

/** خطاهایی که با اقدام کاربر (یا انتخاب کانال دیگر) قابل رفع‌اند → 422 */
const USER_ACTION_CODES = new Set([
  "BALE_NOT_LINKED",
  "BALE_NOT_REGISTERED",
  "BALE_INVALID_PHONE",
  "BALE_PAYMENT_REQUIRED",
  "BALE_CONTACT_LIMIT",
]);

/**
 * ارسال کد یک‌بارمصرف به شمارهٔ تلفن.
 * POST /api/auth/otp/request  { phone, channel?: "sms" | "bale" }
 *
 * کانال `sms` پیامک متنی به شمارهٔ تلفن می‌فرستد و کانال `bale` پیام را از
 * طریق پیام‌رسان بله (با همان شمارهٔ تلفن) تحویل می‌دهد.
 * اگر ارسال شکست بخورد، کد ساخته‌شده باطل می‌شود تا کاربر فوراً بتواند با کانال دیگر تلاش کند.
 */
export async function POST(req: Request) {
  try {
    const body = otpRequestSchema.parse(await req.json().catch(() => ({})));
    const provider = createSmsProvider(body.channel);

    // در production هرگز نباید کد به‌جای ارسال واقعی در پاسخ بماند.
    // این بررسی قبل از ساخت OTP است تا شماره بی‌دلیل قفل نشود.
    if (provider.name === "mock" && env.isProduction) {
      return apiError(
        503,
        "SMS_NOT_CONFIGURED",
        body.channel === "bale"
          ? "سرویس بله تنظیم نشده است. لطفاً از پیامک استفاده کنید."
          : "سرویس پیامک تنظیم نشده است. لطفاً بعداً دوباره تلاش کنید.",
      );
    }

    const result = await requestOtp(body.phone);

    if (!result.ok) {
      return apiError(
        429,
        result.reason === "cooldown" ? "OTP_COOLDOWN" : "OTP_RATE_LIMITED",
        result.reason === "cooldown"
          ? `تا ${result.retryAfterSeconds} ثانیهٔ دیگر دوباره تلاش کنید.`
          : "تعداد درخواست کد بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.",
        { retryAfterSeconds: result.retryAfterSeconds },
      );
    }

    const text =
      body.channel === "bale"
        ? `کد ورود شما به سامانهٔ نوبت‌دهی (بله): ${result.code}\nاین کد تا ۵ دقیقه اعتبار دارد.`
        : `کد ورود شما به سامانهٔ نوبت‌دهی: ${result.code}\nاین کد تا ۵ دقیقه اعتبار دارد.`;

    try {
      await provider.send({ to: body.phone, text, otp: result.code });
    } catch (error) {
      // ارسال ناموفق نباید سهمیه/کول‌داون کاربر را مصرف کند.
      await discardOtp(result.otpId).catch((discardError) => {
        console.error("[otp] حذف کد ناموفق ممکن نشد:", discardError);
      });

      if (error instanceof SmsProviderError) {
        console.error(
          `[otp] ارسال از طریق ${provider.name} ناموفق بود (${error.code}): ${error.detail ?? error.userMessage}`,
        );

        const extra: Record<string, unknown> = {};
        if (error.code === "BALE_NOT_LINKED") {
          // لینک باز کردن ربات بله تا کاربر شماره‌اش را پیوند بزند.
          const botUrl = await getBaleBotLink().catch(() => null);
          if (botUrl) extra.botUrl = botUrl;
        }

        const status = USER_ACTION_CODES.has(error.code)
          ? 422
          : error.code === "BALE_RATE_LIMITED"
            ? 429
            : 502;

        return apiError(
          status,
          error.code,
          error.userMessage,
          Object.keys(extra).length > 0 ? extra : undefined,
        );
      }

      console.error("[otp] ارسال کد ناموفق بود:", error);
      return apiError(
        502,
        "SMS_FAILED",
        body.channel === "bale"
          ? "ارسال پیام در بله انجام نشد. لطفاً کمی بعد یا با پیامک دوباره تلاش کنید."
          : "ارسال پیامک انجام نشد. لطفاً کمی بعد دوباره تلاش کنید.",
      );
    }

    // در حالت توسعه و وقتی ارائه‌دهندهٔ واقعی تنظیم نشده، کد را برمی‌گردانیم
    // تا بتوان بدون سرویس پیامک هم سیستم را تست کرد.
    const exposeCode = provider.name === "mock" && !env.isProduction;
    return Response.json({
      ok: true,
      channel: body.channel,
      expiresAt: result.expiresAt.toISOString(),
      ...(exposeCode ? { devCode: result.code } : {}),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
