import { PagePlaceholder } from "@/components/ui/placeholder";
import { User } from "@/components/ui/icons";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function Page() {
  requireRole("model");
  return <PagePlaceholder title="پنل مدل مویی" icon={<User className="h-7 w-7" />} />;
}
