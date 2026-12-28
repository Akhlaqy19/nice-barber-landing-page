"use client";
import { useState } from "react";
import { createBooking } from "@/lib/api";
export function useBooking() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function book(slotId: string) {
    setPending(true); setError("");
    try { return await createBooking(slotId); }
    catch (e) { setError((e as Error).message); return null; }
    finally { setPending(false); }
  }
  return { book, pending, error };
}
