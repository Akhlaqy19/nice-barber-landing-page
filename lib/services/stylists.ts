import { prisma } from "@/lib/db";

export interface StylistDto {
  id: string;
  displayName: string;
  specialty: string;
  bio: string;
  experienceYears: number;
}

/**
 * دادهٔ پشتیبان بخش اساتید.
 * وقتی دیتابیس در دسترس نباشد یا هنوز استادی ثبت نشده باشد، صفحهٔ اصلی
 * به‌جای خطای ۵۰۰ با این محتوا رندر می‌شود.
 */
const FALLBACK_STYLISTS: StylistDto[] = [
  {
    id: "stylist-1",
    displayName: "استاد ارشد آرایش",
    specialty: "کوتاهی و فرم‌دهی مو",
    bio: "بیش از ده سال تجربه در آموزش عملی و همراهی هنرجوها تا اولین تجربهٔ حرفه‌ای.",
    experienceYears: 12,
  },
  {
    id: "stylist-2",
    displayName: "متخصص رنگ و مش",
    specialty: "رنگ، مش و بالیاژ",
    bio: "هنرمندی با تجربه در رنگ‌های تخصصی و آموزش تکنیک‌های مدرن به هنرجویان.",
    experienceYears: 8,
  },
];

/** استادهای فعال — بخش معرفی عمومی سایت. */
export async function listStylists(): Promise<StylistDto[]> {
  try {
    const rows = await prisma.stylist.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, displayName: true, specialty: true, bio: true, experienceYears: true },
    });
    return rows.length > 0 ? rows : FALLBACK_STYLISTS;
  } catch {
    return FALLBACK_STYLISTS;
  }
}

/** پروفایل یک استاد؛ اگر دیتابیس در دسترس نبود از دادهٔ پشتیبان خوانده می‌شود. */
export async function getStylist(id: string): Promise<StylistDto | null> {
  try {
    const row = await prisma.stylist.findUnique({
      where: { id },
      select: { id: true, displayName: true, specialty: true, bio: true, experienceYears: true },
    });
    if (row) return row;
  } catch {
    // دیتابیس در دسترس نیست — همان‌طور در صفحهٔ اصلی، به دادهٔ پشتیبان می‌افتیم.
  }
  return FALLBACK_STYLISTS.find((s) => s.id === id) ?? null;
}
