import type { Booking, Station, Stylist, TimeSlot } from "./types";
export const stylists: Stylist[] = [
  { id: "s1", displayName: "استاد نمونه ۱", specialty: "کوتاهی", bio: "آموزش اصول کوتاهی.", experienceYears: 8 },
  { id: "s2", displayName: "استاد نمونه ۲", specialty: "رنگ و مش", bio: "آموزش ترکیب رنگ.", experienceYears: 6 },
];
export const stations: Station[] = [
  { id: "c1", name: "صندلی ۱", stylistId: "s1" },
  { id: "c2", name: "صندلی ۲", stylistId: "s2" },
];
function makeSlots(): TimeSlot[] {
  return stations.flatMap((st) => [1, 2, 3].map((d) => {
    const day = new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10);
    return { id: `${st.id}-${d}`, stationId: st.id, stylistId: st.stylistId,
      startAt: `${day}T10:00:00+03:30`, endAt: `${day}T12:00:00+03:30`, capacity: 2, bookedCount: 0 };
  }));
}
// حافظهٔ موقت؛ با ری‌استارت سرور پاک می‌شود
const g = globalThis as unknown as { db?: { slots: TimeSlot[]; bookings: Booking[] } };
export const db = (g.db ??= { slots: makeSlots(), bookings: [] });
