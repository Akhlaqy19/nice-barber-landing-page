/**
 * تنظیم / حذف Webhook برای ربات بله.
 *
 * استفاده:
 *   node scripts/set-bale-webhook.js https://your-domain.com
 *   node scripts/set-bale-webhook.js --delete
 *
 * متغیرهای محیطی (از .env هم خوانده می‌شوند):
 *   BALE_API_TOKEN        توکن ربات بله (الزامی)
 *   BALE_API_BASE         پیش‌فرض https://tapi.bale.ai
 *   BALE_WEBHOOK_SECRET   اختیاری؛ اگر ست باشد به آدرس webhook به‌صورت ?secret=... اضافه می‌شود
 *
 * نکته: بعد از تنظیم webhook، پولر خودکار غیرفعال می‌شود (getWebhookInfo بررسی می‌شود).
 * روی Vercel حتماً از webhook استفاده کنید؛ پولینگ طولانی در محیط serverless پایدار نیست.
 */
const fs = require("node:fs");
const path = require("node:path");

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(path.resolve(process.cwd(), ".env"));

const args = process.argv.slice(2);
const deleteMode = args.includes("--delete") || args.includes("delete");
const baseUrl = args.find((arg) => !arg.startsWith("--") && arg !== "delete");

const token = (process.env.BALE_API_TOKEN || "").trim();
const apiBase = (process.env.BALE_API_BASE || "https://tapi.bale.ai").trim().replace(/\/+$/, "");
const secret = (process.env.BALE_WEBHOOK_SECRET || "").trim();

if (!token) {
  console.error("❌ متغیر محیطی BALE_API_TOKEN تنظیم نشده است.");
  process.exit(1);
}

async function call(method, payload) {
  const response = await fetch(`${apiBase}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload ?? {}),
  });
  const data = await response.json().catch(() => null);
  return { response, data };
}

async function main() {
  if (deleteMode) {
    console.log("🚀 حذف webhook بله…");
    const { data } = await call("deleteWebhook");
    if (data?.ok) {
      console.log("✅ webhook حذف شد. حالا پولینگ (در صورت فعال بودن) می‌تواند کار کند.");
    } else {
      console.error("❌ خطا در حذف webhook:", data);
      process.exitCode = 1;
    }
    return;
  }

  if (!baseUrl) {
    console.error("❌ لطفاً آدرس عمومی سرور خود را وارد کنید.");
    console.error("   مثال: node scripts/set-bale-webhook.js https://example.com");
    process.exit(1);
  }

  const webhookUrl = new URL("/api/bale/webhook", baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  if (secret) webhookUrl.searchParams.set("secret", secret);

  console.log(`🚀 تنظیم webhook روی: ${webhookUrl.origin}${webhookUrl.pathname}${secret ? "?secret=***" : ""}`);
  const { data } = await call("setWebhook", { url: webhookUrl.toString() });

  if (data?.ok) {
    console.log("✅ webhook با موفقیت تنظیم شد.");
    console.log("   حالا وقتی کاربران به ربات پیام دهند یا شماره‌شان را بفرستند، در سرور ذخیره می‌شود.");
    if (!secret) {
      console.warn("⚠ BALE_WEBHOOK_SECRET تنظیم نشده؛ بهتر است برای محافظت از webhook ست شود.");
    }
  } else {
    console.error("❌ خطا در تنظیم webhook:", data);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("❌ خطای غیرمنتظره:", error);
  process.exitCode = 1;
});
