import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";

/**
 * نگاشت شمارهٔ تلفن (نرمال‌شده به `+98…`) به chat_id بله.
 * همهٔ توابع ورودی را نرمال می‌کنند تا `۰۹۱۲…`، `+98912…` و `98912…`
 * همه به یک رکورد اشاره کنند.
 */

function requireNormalizedPhone(phone: string): string {
  const normalized = normalizePhone(phone);
  if (!normalized) {
    throw new Error("شمارهٔ تلفن برای نگاشت بله معتبر نیست.");
  }
  return normalized;
}

/**
 * ذخیره یا به‌روزرسانی نگاشت شماره تلفن به chat_id بله.
 * اگر همین chat_id قبلاً به شمارهٔ دیگری وصل بود، نگاشت قدیمی حذف می‌شود
 * تا پیام‌های شمارهٔ قبلی به چت جدید نرود.
 */
export async function upsertBaleChatId(phone: string, chatId: bigint): Promise<void> {
  const normalized = requireNormalizedPhone(phone);

  await prisma.$transaction([
    prisma.baleChatMapping.deleteMany({
      where: { chatId, NOT: { phone: normalized } },
    }),
    prisma.baleChatMapping.upsert({
      where: { phone: normalized },
      update: { chatId },
      create: { phone: normalized, chatId },
    }),
  ]);
}

/**
 * دریافت chat_id بله برای یک شماره تلفن.
 * اگر یافت نشود، null برمی‌گرداند.
 */
export async function getBaleChatId(phone: string): Promise<bigint | null> {
  const normalized = normalizePhone(phone);
  const candidates = normalized && normalized !== phone.trim() ? [normalized, phone.trim()] : [normalized ?? phone.trim()];
  if (candidates.length === 0) return null;

  const record = await prisma.baleChatMapping.findFirst({
    where: { phone: { in: candidates } },
  });
  return record?.chatId ?? null;
}

/** حذف نگاشت (مثلاً وقتی کاربر ربات را بلاک کرده یا چت پیدا نمی‌شود). */
export async function deleteBaleChatId(phone: string): Promise<void> {
  const normalized = normalizePhone(phone);
  const candidates = normalized && normalized !== phone.trim() ? [normalized, phone.trim()] : [normalized ?? phone.trim()];
  if (candidates.length === 0) return;

  await prisma.baleChatMapping.deleteMany({
    where: { phone: { in: candidates } },
  });
}
