import { PagePlaceholder } from "@/components/ui/placeholder";
import { Shield } from "@/components/ui/icons";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function Page() {
  requireRole("admin");
  return <PagePlaceholder title="پنل مدیر" icon={<Shield className="h-7 w-7" />} />;
}
