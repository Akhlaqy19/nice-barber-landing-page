import { PagePlaceholder } from "@/components/ui/placeholder";
import { GraduationCap } from "@/components/ui/icons";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function Page() {
  requireRole("trainee");
  return <PagePlaceholder title="پنل هنرجو" icon={<GraduationCap className="h-7 w-7" />} />;
}
