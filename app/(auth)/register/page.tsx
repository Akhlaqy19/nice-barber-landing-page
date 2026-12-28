import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/ui/placeholder";
import { User } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "ثبت‌نام",
};

export default function Page() {
  return <PagePlaceholder title="ثبت‌نام" icon={<User className="h-7 w-7" />} />;
}
