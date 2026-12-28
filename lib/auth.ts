import { redirect } from "next/navigation";
import type { Role } from "./types";
// MOCK: احراز هویت واقعی نیست. نقش را برای تست عوض کنید.
export const getCurrentUser = (): { id: string; role: Role } => ({ id: "u1", role: "trainee" });
export function requireRole(role: Role) {
  const user = getCurrentUser();
  if (user.role !== role) redirect("/login");
  return user;
}
