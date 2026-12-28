"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { ArrowLeft, Calendar, Check, Clock } from "@/components/ui/icons";
import { useBooking } from "@/hooks/useBooking";
import { useSlots } from "@/hooks/useSlots";
import { formatSlot } from "@/lib/date";
import type { Stylist } from "@/lib/types";

export function BookingWizard({
  stylists,
  initialStylistId = "",
}: {
  stylists: Stylist[];
  initialStylistId?: string;
}) {
  const [stylistId, setStylistId] = useState(initialStylistId);
  const { slots, loading, error: loadError, reload } = useSlots(stylistId);
  const { book, pending, error } = useBooking();
  const router = useRouter();

  const selectedStylist = stylists.find((stylist) => stylist.id === stylistId);
  const alertMessage = error || loadError;

  async function choose(slotId: string) {
    const booking = await book(slotId);
    if (booking) router.push(`/booking/${booking.id}`);
    else reload();
  }

  return (
    <div className="grid gap-5">
      {/* گام ۱: انتخاب استاد */}
      <section
        aria-labelledby="booking-stylist-title"
        className="float-card rounded-[1.75rem] border border-line bg-surface p-5 shadow-soft sm:p-7"
      >
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden="true"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage text-base font-black text-sage-deep"
          >
            ۱
          </span>
          <div>
            <h2 id="booking-stylist-title" className="text-lg font-extrabold text-ink sm:text-xl">
              ۱. انتخاب استاد
            </h2>
            <p className="mt-1 text-sm leading-7 text-muted">
              استادی را که می‌خواهی کنارش تمرین کنی انتخاب کن تا زمان‌های آزادش را ببینی.
            </p>
          </div>
        </div>

        <div role="group" aria-labelledby="booking-stylist-title" className="mt-5 grid gap-3 sm:grid-cols-2">
          {stylists.map((stylist) => {
            const selected = stylist.id === stylistId;
            return (
              <button
                key={stylist.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setStylistId(stylist.id)}
                className={`focus-ring group flex min-h-[4.5rem] cursor-pointer items-center gap-4 rounded-2xl border p-4 text-right transition duration-200 ease-soft ${
                  selected
                    ? "border-pine bg-pine text-paper shadow-soft"
                    : "border-line bg-paper/60 text-ink hover:border-pine/30 hover:bg-paper"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl text-lg font-black ${
                    selected ? "bg-sand text-pine-deep" : "bg-clay text-surface"
                  }`}
                >
                  <span className="absolute -left-3 -top-3 h-7 w-7 rounded-full border border-current opacity-20" />
                  <span className="relative">{stylist.displayName.slice(-1)}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-extrabold">{stylist.displayName}</span>
                  <span className={`mt-1 block text-xs leading-6 ${selected ? "text-paper/80" : "text-muted"}`}>
                    {stylist.specialty} · {stylist.experienceYears} سال تجربه
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${
                    selected ? "border-sand bg-sand text-pine-deep" : "border-line text-transparent"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* گام ۲: انتخاب زمان */}
      <section
        aria-labelledby="booking-slots-title"
        aria-busy={pending || loading}
        className="float-card rounded-[1.75rem] border border-line bg-surface p-5 shadow-soft sm:p-7"
      >
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden="true"
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-base font-black ${
              stylistId ? "bg-clay text-surface" : "bg-paper text-muted"
            }`}
          >
            ۲
          </span>
          <div>
            <h2 id="booking-slots-title" className="text-lg font-extrabold text-ink sm:text-xl">
              ۲. انتخاب زمان
            </h2>
            <p className="mt-1 text-sm leading-7 text-muted">
              {selectedStylist
                ? `زمان‌های آزاد ${selectedStylist.displayName} را ببین و یکی را برای رزرو انتخاب کن.`
                : "برای دیدن زمان‌های آزاد، اول استادت را انتخاب کن."}
            </p>
          </div>
        </div>

        <div className="mt-5">
          {!stylistId ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-paper/50 px-5 py-10 text-center">
              <span
                aria-hidden="true"
                className="grid h-12 w-12 place-items-center rounded-2xl bg-paper text-muted"
              >
                <Calendar className="h-6 w-6" />
              </span>
              <p className="text-sm font-semibold text-ink-soft">هنوز استادی انتخاب نکرده‌ای.</p>
              <p className="max-w-sm text-xs leading-6 text-muted">
                با انتخاب استاد در گام اول، زمان‌های تمرین او همین‌جا نمایش داده می‌شود.
              </p>
            </div>
          ) : loading ? (
            <div role="status" aria-live="polite" className="grid gap-3 sm:grid-cols-2">
              <span className="sr-only">در حال دریافت زمان‌های آزاد…</span>
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  aria-hidden="true"
                  className="h-[6.5rem] animate-pulse rounded-2xl border border-line bg-paper/70"
                />
              ))}
            </div>
          ) : slots.length === 0 && !loadError ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-paper/50 px-5 py-10 text-center">
              <span
                aria-hidden="true"
                className="grid h-12 w-12 place-items-center rounded-2xl bg-paper text-muted"
              >
                <Clock className="h-6 w-6" />
              </span>
              <p className="text-sm font-semibold text-ink-soft">برای این استاد زمان آزادی ثبت نشده است.</p>
              <p className="max-w-sm text-xs leading-6 text-muted">
                می‌توانی استاد دیگری را انتخاب کنی یا کمی بعد دوباره سر بزنی.
              </p>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {slots.map((slot) => {
                const full = slot.bookedCount >= slot.capacity;
                const percent = Math.min(100, Math.round((slot.bookedCount / slot.capacity) * 100));
                const timeLabel = formatSlot(slot.startAt);
                return (
                  <li key={slot.id}>
                    <button
                      type="button"
                      disabled={pending || full}
                      onClick={() => choose(slot.id)}
                      className="focus-ring group flex h-full w-full cursor-pointer flex-col gap-4 rounded-2xl border border-line bg-paper/60 p-4 text-right transition duration-200 ease-soft hover:-translate-y-0.5 hover:border-pine/35 hover:bg-paper hover:shadow-soft disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:border-line disabled:hover:shadow-none"
                    >
                      <span className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage text-sage-deep"
                        >
                          <Calendar className="h-5 w-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-extrabold leading-7 text-ink sm:text-base">
                            {timeLabel}
                          </span>
                          <span className="mt-0.5 block text-xs leading-6 text-muted">
                            ظرفیت این زمان: {slot.bookedCount} از {slot.capacity} پر شده
                          </span>
                        </span>
                      </span>

                      <span className="mt-auto flex items-center justify-between gap-3 border-t border-line/70 pt-3">
                        <span className="min-w-0 flex-1">
                          <span className="block h-1.5 overflow-hidden rounded-full bg-line/70" aria-hidden="true">
                            <span
                              className={`block h-full rounded-full ${full ? "bg-clay" : "bg-pine-soft"}`}
                              style={{ width: `${percent}%` }}
                            />
                          </span>
                        </span>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold ${
                            full ? "text-clay-deep" : "text-pine"
                          }`}
                        >
                          {full ? (
                            "ظرفیت تکمیل"
                          ) : pending ? (
                            "در حال ثبت…"
                          ) : (
                            <>
                              رزرو این زمان
                              <ArrowLeft className="h-3.5 w-3.5 transition duration-200 group-hover:-translate-x-0.5" />
                            </>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {pending ? (
          <p role="status" aria-live="polite" className="mt-4 text-sm font-semibold text-pine">
            در حال ثبت رزروت هستیم…
          </p>
        ) : null}

        {alertMessage ? (
          <p
            role="alert"
            className="mt-4 rounded-2xl border border-danger/20 bg-danger/[0.07] px-4 py-3 text-sm font-semibold leading-7 text-danger"
          >
            {alertMessage}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs leading-6 text-muted">
            <Check className="h-4 w-4 shrink-0 text-sage-deep" />
            رزروت در انتظار تأیید استاد ثبت می‌شود.
          </p>
          <Button variant="ghost" size="sm" onClick={reload} disabled={!stylistId || loading || pending}>
            به‌روزرسانی زمان‌ها
          </Button>
        </div>
      </section>
    </div>
  );
}
