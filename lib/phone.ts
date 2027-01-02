const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** تبدیل ارقام فارسی/عربی به لاتین (ورودی کاربر ممکن است با صفحه‌کلید فارسی باشد). */
function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(FA_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

/**
 * نرمال‌سازی شمارهٔ موبایل ایران به قالب `+989xxxxxxxxx`.
 * ورودی کاربر می‌تواند با ۰، ۹، ۹۸، +۹۸، ۰۰۹۸ یا ارقام فارسی/عربی باشد
 * و فاصله، خط تیره یا پرانتز هم داشته باشد.
 */
export function normalizePhone(input: string): string | null {
  const digits = toLatinDigits(input).replace(/[^\d]/g, "");
  if (!digits) return null;

  let local = digits;
  if (local.startsWith("0098")) {
    local = local.slice(4);
  } else if (local.startsWith("98") && local.length === 12) {
    local = local.slice(2);
  } else if (local.startsWith("0")) {
    local = local.slice(1);
    // حالت ۰۹۸… (صفر + پیش‌شمارهٔ کشور)
    if (local.startsWith("98") && local.length === 12) local = local.slice(2);
  }

  if (!/^9\d{9}$/.test(local)) return null;
  return `+98${local}`;
}

/** نمایش خوانا برای کاربر: ۰۹۱۲… */
export function formatPhone(phone: string): string {
  const local = phone.replace(/^\+98/, "0");
  return local;
}

/**
 * قالب شماره برای سرویس‌های بله (سفیر و Bot API):
 * پیش‌شمارهٔ ۹۸ بدون علامت + مثل `989123456789`.
 */
export function toBalePhone(input: string): string | null {
  const normalized = normalizePhone(input);
  return normalized ? normalized.slice(1) : null;
}

/** بررسی ساختار شمارهٔ موبایل ایران (۰۹xxxxxxxxx). */
export function isValidIranMobile(input: string): boolean {
  return normalizePhone(input) !== null;
}
