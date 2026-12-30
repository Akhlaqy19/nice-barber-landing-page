import { callBaleBot } from "@/lib/bale/api";
import { handleBaleUpdate, type BaleUpdate } from "@/lib/bale/updates";
import { env } from "@/lib/env";

interface PollerState {
  running: boolean;
  lastUpdateId: number | null;
}

const globalForBale = globalThis as unknown as { __balePoller?: PollerState };
const state: PollerState = (globalForBale.__balePoller ??= { running: false, lastUpdateId: null });

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * شروع دریافت خودکار پیام‌های بله (Long Polling).
 * روی سرورهایی که وب‌هوک تنظیم کرده‌اند یا محیط serverless (Vercel)، خودکار غیرفعال می‌شود.
 */
export function startBalePoller(): void {
  if (!env.baleApiToken) return;
  if (!env.balePolling) {
    console.info("[bale-poller] polling disabled (BALE_POLLING=false or serverless); use webhook.");
    return;
  }
  if (state.running) return;

  state.running = true;
  console.info("[bale-poller] starting Bale long polling…");
  void poll();
}

async function poll(): Promise<void> {
  try {
    // اگر وب‌هوک فعال باشد، getUpdates خطا می‌دهد؛ پس اول بررسی می‌کنیم.
    const info = await callBaleBot<{ url?: string }>("getWebhookInfo", undefined, 10_000);
    if (info.ok && info.result?.url) {
      console.info("[bale-poller] webhook is active; polling skipped.");
      state.running = false;
      return;
    }
  } catch (error) {
    console.error(
      "[bale-poller] getWebhookInfo failed:",
      error instanceof Error ? error.message : error,
    );
  }

  while (state.running) {
    const startedAt = Date.now();
    try {
      const payload: Record<string, unknown> = { timeout: 30, limit: 100 };
      if (state.lastUpdateId !== null) payload.offset = state.lastUpdateId + 1;

      const response = await callBaleBot<BaleUpdate[]>("getUpdates", payload, 40_000);

      if (response.ok === false) {
        console.error(`[bale-poller] getUpdates failed: ${response.description ?? "unknown error"}`);
        await sleep(5_000);
        continue;
      }

      const updates = Array.isArray(response.result) ? response.result : [];
      for (const update of updates) {
        if (typeof update.update_id === "number") {
          state.lastUpdateId = Math.max(state.lastUpdateId ?? -1, update.update_id);
        }
        try {
          await handleBaleUpdate(update);
        } catch (error) {
          console.error(
            "[bale-poller] failed to handle update:",
            error instanceof Error ? error.message : error,
          );
        }
      }

      // اگر سرور بدون long-poll فوراً پاسخ خالی داد، حلقه را با تأخیر کوتاه ادامه می‌دهیم
      // تا درخواست‌ها پشت سر هم به API شلیک نشوند.
      if (updates.length === 0 && Date.now() - startedAt < 1_000) {
        await sleep(1_000);
      }
    } catch (error) {
      // AbortError یعنی مهلت long-poll تمام شده؛ حلقه را بدون تأخیر ادامه می‌دهیم.
      if (!(error instanceof Error && error.name === "AbortError")) {
        console.error("[bale-poller] error:", error instanceof Error ? error.message : error);
        await sleep(3_000);
      }
    }
  }
}
