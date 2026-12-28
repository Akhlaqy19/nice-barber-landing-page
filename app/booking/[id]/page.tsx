import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, CircleCheck, Home, Scissors } from "@/components/ui/icons";
import { formatSlot } from "@/lib/date";
import { db, stylists } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "رزرو ثبت شد",
};

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const booking = db.bookings.find((item) => item.id === id);
  if (!booking) notFound();

  const slot = db.slots.find((item) => item.id === booking.slotId);
  const stylist = slot ? stylists.find((item) => item.id === slot.stylistId) : undefined;

  return (
    <section
      aria-labelledby="booking-success-title"
      className="float-card relative isolate mx-auto max-w-2xl overflow-hidden rounded-[2.25rem] border border-line bg-surface px-6 py-10 shadow-soft sm:px-10 sm:py-12"
    >
      <div
        aria-hidden="true"
        className="ring-pattern absolute inset-x-0 top-0 h-32 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <div aria-hidden="true" className="absolute -left-16 -bottom-20 h-52 w-52 rounded-full bg-sage/50" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <span
          aria-hidden="true"
          className="grid h-16 w-16 place-items-center rounded-[1.4rem] bg-success/10 text-success shadow-soft"
        >
          <CircleCheck className="h-8 w-8" />
        </span>
        <h1
          id="booking-success-title"
          className="mt-5 text-2xl font-black leading-[1.4] text-ink sm:text-3xl"
        >
          درخواست رزرو ثبت شد
        </h1>
        <p className="mt-3 text-base leading-8 text-ink-soft">
          رزرو ثبت شد و در انتظار تأیید استاد است.
        </p>

        <p className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-sage px-4 py-2 text-sm font-bold text-sage-deep">
          کد پیگیری:
          <bdi className="font-mono text-xs tracking-wide sm:text-sm">{booking.id}</bdi>
        </p>
      </div>

      {(stylist || slot) && (
        <dl className="relative z-10 mt-8 grid gap-3 rounded-[1.5rem] border border-line bg-paper/60 p-4 sm:grid-cols-2 sm:p-5">
          {stylist ? (
            <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 shadow-soft">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-clay/10 text-clay-deep"
              >
                <Scissors className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs text-muted">استاد</dt>
                <dd className="mt-0.5 text-sm font-extrabold text-ink">{stylist.displayName}</dd>
              </div>
            </div>
          ) : null}
          {slot ? (
            <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 shadow-soft">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage text-sage-deep"
              >
                <Calendar className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs text-muted">زمان</dt>
                <dd className="mt-0.5 text-sm font-extrabold leading-7 text-ink">{formatSlot(slot.startAt)}</dd>
              </div>
            </div>
          ) : null}
        </dl>
      )}

      <div className="relative z-10 mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/booking"
          className="focus-ring inline-flex min-h-12 items-center gap-2 rounded-full bg-pine px-6 text-sm font-bold text-paper shadow-soft transition duration-200 ease-soft hover:-translate-y-0.5 hover:bg-pine-deep"
        >
          رزرو دیگر
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <Link
          href="/"
          className="focus-ring inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-surface px-6 text-sm font-bold text-ink transition duration-200 ease-soft hover:border-pine/30 hover:bg-paper"
        >
          <Home className="h-4 w-4" />
          بازگشت به صفحهٔ اصلی
        </Link>
      </div>
    </section>
  );
}
