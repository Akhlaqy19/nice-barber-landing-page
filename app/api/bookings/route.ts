import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/mock-data";
import type { Booking } from "@/lib/types";
const fail = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });
export async function POST(req: Request) {
  const user = getCurrentUser(); // هویت از سرور، نه از body
  if (user.role !== "trainee")
    return fail(403, "FORBIDDEN", "فقط هنرجو می‌تواند رزرو کند");
  const body = await req.json().catch(() => null);
  const slot = db.slots.find((s) => s.id === body?.slotId);
  if (!slot) return fail(404, "SLOT_NOT_FOUND", "بازه پیدا نشد");
  if (
    db.bookings.some(
      (b) =>
        b.slotId === slot.id &&
        b.traineeId === user.id &&
        b.status !== "cancelled",
    )
  )
    return fail(409, "DUPLICATE", "این بازه را قبلاً رزرو کرده‌اید");
  if (slot.bookedCount >= slot.capacity)
    return fail(409, "SLOT_FULL", "ظرفیت این بازه تکمیل است");
  const booking: Booking = {
    id: crypto.randomUUID(),
    traineeId: user.id,
    slotId: slot.id,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  slot.bookedCount++;
  db.bookings.push(booking);
  return Response.json(booking, { status: 201 });
}
