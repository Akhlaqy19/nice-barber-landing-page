import { db } from "@/lib/mock-data";
export function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("stylistId");
  return Response.json(db.slots.filter((s) => !id || s.stylistId === id));
}
