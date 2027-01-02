# salon-app

اجرا: `npm install` سپس `npm run dev` → http://localhost:3000 (Node.js 20 یا بالاتر)

کار می‌کند (طراحی‌شده برای): لیست/پروفایل استاد، رزرو با ظرفیت، API mock.
ناقص: auth، پنل‌ها، پکیج، گالری، دعوت مدل، انتخاب صندلی، Modal، SlotCalendar/SlotCard، PortfolioGrid، StationSelector، StatCard، BookingTable.
نکته: تاریخ شمسی با Intl انجام شده؛ date-fns-jalali وقتی date picker لازم شد اضافه شود.

## دیتابیس

از **Postgres** استفاده می‌شود (نقشهٔ قدیمی SQLite بود و روی Vercel کار نمی‌کند،
چون فایل `.db` باید روی دیسک ماندگار نوشته شود و محیط سرورلس Vercel این امکان را ندارد).

یک دیتابیس رایگان بسازید و رشتهٔ اتصال را در `.env` بگذارید:

- Neon: <https://console.neon.tech> → Create a Neonneon → Copy `DATABASE_URL`
- یا Vercel → Storage → Create Database → Postgres

```
DATABASE_URL="postgresql://USER:***@HOST/database?sslmode=require"
```

ساخت جدول‌ها و داده اولیه:

```bash
npm run db:deploy   # اعمال migrationها
npm run db:seed     # مدیر، صندلی‌ها، تنظیمات و استادهای نمونه
```

## دیپلو روی Vercel

1. در داشبورد Vercel، پروژه را به repository متصل کنید (یا `vercel` CLI).
2. **Settings → Environment Variables** → متغیر `DATABASE_URL` را با همان رشتهٔ Postgres
   (ترجیحاً connection pooler با `?sslmode=require`) برای محیط‌های Production و Preview اضافه کنید.
   `SESSION_SECRET` را هم با یک مقدار تصادفی ≥۳۲ نویسه ست کنید.
3. یک بار migrationها را اعمال کنید (از محلی، با همان `DATABASE_URL`):
   `npm run db:deploy`
4. Deploy کنید. اسکریپت `build` فقط `prisma generate && next build` است؛
   به دیتابیس وصل نمی‌شود، پس دیپلو حتی با دیتابیس خالی هم موفق است.

نکته: اگر `DATABASE_URL` ست نشود یا دیتابیس در دسترس نباشد، صفحهٔ اصلی و `/stylists`
با دادهٔ پشتیبان استادهای نمونه رندر می‌شوند و ۵۰۰ نمی‌دهند؛ بخش‌های نیازمند
دیتابیس (صف نوبت، پنل‌ها، ورود) همان‌جا خطا می‌دهند تا مشکل زودتر دیده شود.

## ارسال کد تأیید از طریق بله

در صفحهٔ ورود، کاربر می‌تواند به‌جای پیامک، دریافت کد از **پیام‌رسان بله** را انتخاب کند.
دو مسیر پیاده‌سازی شده است:

### ۱) سرویس «سفیر» بله (پیشنهادی — برای هر شمارهٔ ورودی)

سرویس سفیر بله پیام را مستقیماً با **شمارهٔ موبایل** به هر کاربری که در بله حساب دارد
تحویل می‌دهد و نیازی به استارت‌کردن قبلی ربات نیست.

1. در [پنل کسب‌وکار بله](https://business.bale.ai) سرویس سفیر را فعال کنید و
   `api-access-key` و `bot_id` بازوی فرستنده را بردارید.
2. در `.env` (و Vercel → Environment Variables) این متغیرها را ست کنید:

```bash
BALE_SAFIR_API_KEY="کلید-دسترسی-سفیر"
BALE_SAFIR_BOT_ID="123456789"
# اختیاری؛ پیش‌فرض:
# BALE_SAFIR_API_BASE="https://safir.bale.ai"
```

برای OTP، از پیام ویژهٔ `otp_message` سرویس سفیر استفاده می‌شود (ارسال از بازوی رسمی
کد یک‌بارمصرف بله با دکمهٔ کپی). اگر شماره در بله حساب نداشته باشد، API کد
`BALE_NOT_REGISTERED` برمی‌گرداند و در فرم ورود دکمهٔ «دریافت کد با پیامک» نمایش داده می‌شود.
اگر ارسال ناموفق باشد، کد ساخته‌شده باطل می‌شود تا شماره دچار محدودیت ۶۰ ثانیه‌ای نشود.

### ۲) ربات بله با Bot API (روش جایگزین)

این روش فقط برای شماره‌هایی کار می‌کند که قبلاً ربات شما را استارت کرده و شماره‌شان را
با دکمهٔ «ارسال شماره موبایل» ارسال کرده‌اند (نگاشت `phone → chat_id` در جدول
`BaleChatMapping` ذخیره می‌شود). برای «هر شمارهٔ ورودی» از سرویس سفیر بالا استفاده کنید.

```bash
BALE_API_TOKEN="توکن-ربات-بله"
# BALE_API_BASE="https://tapi.bale.ai"
# BALE_WEBHOOK_SECRET="یک-رشته-تصادفی"
```

- **روی سرور/VPS:** به‌صورت پیش‌فرض پولینگ طولانی (`BALE_POLLING`) هنگام شروع سرور روشن می‌شود
  و نیازی به آدرس عمومی نیست. اگر کاربری بله را انتخاب کند و شماره‌اش هنوز به ربات پیوند
  نخورده باشد، پیام راهنما همراه لینک باز کردن ربات (`https://ble.ir/<username>`) نمایش داده می‌شود.
- **روی Vercel:** پولینگ پیش‌فرض خاموش است؛ webhook را تنظیم کنید:

```bash
node scripts/set-bale-webhook.js https://your-domain.vercel.app
# حذف webhook (برای برگشت به پولینگ):
node scripts/set-bale-webhook.js --delete
```

اگر `BALE_WEBHOOK_SECRET` ست شده باشد، اسکریپت آن را به‌صورت `?secret=...` به آدرس webhook
اضافه می‌کند و route وب‌هوک درخواست‌های بدون secret را رد می‌کند. اگر webhook فعال باشد،
پولر خودکار غیرفعال می‌شود تا تداخلی پیش نیاید.

### تست سریع بدون سرویس واقعی

اگر هیچ‌کدام از متغیرهای بله ست نشده باشند، در محیط توسعه پیام در کنسول سرور چاپ می‌شود و
`devCode` در پاسخ API برمی‌گردد (در production این حالت با خطای `SMS_NOT_CONFIGURED` رد می‌شود).
برای افزودن دستی نگاشت شماره به chat_id (تست مسیر ربات):

```bash
node scripts/seed-bale-mapping.js 09123456789 1310097354
```