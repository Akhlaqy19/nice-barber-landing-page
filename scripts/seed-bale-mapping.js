/**
 * افزودن/به‌روزرسانی دستی نگاشت شمارهٔ موبایل به chat_id بله (برای تست یا مهاجرت).
 *
 * استفاده:
 *   node scripts/seed-bale-mapping.js [phone] [chatId]
 *   مثال: node scripts/seed-bale-mapping.js 09123456789 1310097354
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

function normalizePhone(input) {
  const digits = String(input)
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("0098")) local = local.slice(4);
  else if (local.startsWith("98") && local.length === 12) local = local.slice(2);
  else if (local.startsWith("0")) {
    local = local.slice(1);
    if (local.startsWith("98") && local.length === 12) local = local.slice(2);
  }
  if (!/^9\d{9}$/.test(local)) return null;
  return `+98${local}`;
}

async function main() {
  const phone = normalizePhone(process.argv[2] ?? "+989190661801");
  const rawChatId = process.argv[3] ?? "1310097354";

  if (!phone) {
    console.error("❌ شمارهٔ موبایل معتبر نیست. مثال: 09123456789");
    process.exitCode = 1;
    return;
  }
  if (!/^\d+$/.test(rawChatId)) {
    console.error("❌ chat_id باید عددی باشد.");
    process.exitCode = 1;
    return;
  }

  const chatId = BigInt(rawChatId);
  console.log(`Seeding Bale mapping for ${phone} -> ${chatId}...`);

  await prisma.$transaction([
    prisma.baleChatMapping.deleteMany({ where: { chatId, NOT: { phone } } }),
    prisma.baleChatMapping.upsert({
      where: { phone },
      update: { chatId },
      create: { phone, chatId },
    }),
  ]);

  console.log("Done!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
