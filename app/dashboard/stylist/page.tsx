import { PagePlaceholder } from "@/components/ui/placeholder";
import { Scissors } from "@/components/ui/icons";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function Page() {
  requireRole("stylist");
  return <PagePlaceholder title="پنل استاد" icon={<Scissors className="h-7 w-7" />} />;
}
