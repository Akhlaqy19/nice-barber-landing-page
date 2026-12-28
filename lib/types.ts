export type Role = "trainee" | "model" | "stylist" | "admin";
export interface Stylist { id: string; displayName: string; specialty: string; bio: string; experienceYears: number }
export interface Station { id: string; name: string; stylistId: string }
export interface TimeSlot { id: string; stationId: string; stylistId: string; startAt: string; endAt: string; capacity: number; bookedCount: number }
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed" | "no_show";
export interface Booking { id: string; traineeId: string; slotId: string; status: BookingStatus; createdAt: string }
