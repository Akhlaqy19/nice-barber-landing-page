import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/ui/placeholder";
import { Lock } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "ورود",
};

export default function Page() {
  return <PagePlaceholder title="ورود" icon={<Lock className="h-7 w-7" />} />;
}
