import type { Booking, TimeSlot } from "./types";
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error?.message ?? "خطای سرور");
  return body as T;
}
export const getSlots = (stylistId: string) => request<TimeSlot[]>(`/api/slots?stylistId=${encodeURIComponent(stylistId)}`);
export const createBooking = (slotId: string) => request<Booking>("/api/bookings", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slotId }) });
