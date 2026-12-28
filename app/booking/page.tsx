import type { Metadata } from "next";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { Calendar } from "@/components/ui/icons";
import { stylists } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "رزرو زمان تمرین",
  description: "استاد و زمان تمرینت را انتخاب کن و رزروت را آنلاین ثبت کن.",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ stylist?: string | string[] }>;
}) {
  const { stylist } = await searchParams;
  const requested = typeof stylist === "string" ? stylist : "";
  const initialStylistId = stylists.some((item) => item.id === requested) ? requested : undefined;

  return (
    <div className="mx-auto max-w-4xl">
      <header className="float-card relative isolate mb-7 overflow-hidden rounded-[2rem] bg-pine-deep px-6 py-8 text-paper shadow-soft sm:px-9 sm:py-10">
        <div
          aria-hidden="true"
          className="absolute -left-16 -top-20 h-56 w-56 rounded-full border border-sand/15"
        />
        <div
          aria-hidden="true"
          className="absolute -left-5 -top-9 h-36 w-36 rounded-full border border-sand/10"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-clay/25 blur-2xl"
        />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center">
          <span
            aria-hidden="true"
            className="grid h-14 w-14 shrink-0 place-items-center rounded-[1.2rem] bg-sand text-pine-deep shadow-soft"
          >
            <Calendar className="h-7 w-7" />
          </span>
          <div>
            <h1 className="text-2xl font-black leading-[1.4] text-surface sm:text-3xl">
              رزرو زمان تمرین
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-8 text-paper/80 sm:text-base">
              در دو گام ساده استاد و زمان تمرینت را انتخاب کن؛ رزروت ثبت می‌شود و برای تأیید نزد استاد
              می‌ماند.
            </p>
          </div>
        </div>
      </header>

      <BookingWizard stylists={stylists} initialStylistId={initialStylistId} />
    </div>
  );
}
