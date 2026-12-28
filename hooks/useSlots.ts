"use client";
import { useCallback, useEffect, useState } from "react";
import { getSlots } from "@/lib/api";
import type { TimeSlot } from "@/lib/types";

export function useSlots(stylistId: string) {
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    if (!stylistId) {
      setSlots([]);
      setError("");
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    getSlots(stylistId)
      .then((data) => {
        if (active) setSlots(data);
      })
      .catch((e: Error) => {
        if (active) {
          setSlots([]);
          setError(e.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stylistId, version]);

  return { slots, loading, error, reload };
}
