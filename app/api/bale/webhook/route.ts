import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { handleBaleUpdate, type BaleUpdate } from "@/lib/bale/updates";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

function secretsMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Webhook دریافت پیام‌های بله.
 *
 * وقتی کاربری به ربات پیام می‌ده (مثلاً /start یا ارسال شماره)، بله این endpoint را
 * صدا می‌زند. اگر `BALE_WEBHOOK_SECRET` تنظیم شده باشد، درخواست باید secret را
 * در هدر `x-bale-webhook-secret` یا کوئری `?secret=` داشته باشد.
 *
 * برای تنظیم webhook از `node scripts/set-bale-webhook.js <public-url>` استفاده کنید.
 */
export async function POST(req: NextRequest) {
  try {
    const expectedSecret = env.baleWebhookSecret;
    if (expectedSecret) {
      const provided =
        req.headers.get("x-bale-webhook-secret") ??
        req.nextUrl.searchParams.get("secret") ??
        "";
      if (!secretsMatch(provided, expectedSecret)) {
        return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
      }
    }

    if (!env.baleApiToken) {
      // بدون توکن نمی‌توانیم پاسخ کاربر را بفرستیم؛ ولی 200 می‌دهیم تا بله retry نکند.
      console.warn("[bale-webhook] BALE_API_TOKEN is not set; update ignored.");
      return NextResponse.json({ ok: true });
    }

    const body = (await req.json().catch(() => null)) as BaleUpdate | BaleUpdate[] | null;
    if (!body) return NextResponse.json({ ok: true });

    const updates = Array.isArray(body) ? body : [body];
    for (const update of updates) {
      try {
        await handleBaleUpdate(update);
      } catch (error) {
        console.error(
          "[bale-webhook] failed to handle update:",
          error instanceof Error ? error.message : error,
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[bale-webhook] error:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
