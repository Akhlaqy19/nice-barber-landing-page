"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Scissors, Shield, User } from "@/components/ui/icons";

const roles = [
  { slug: "trainee", label: "هنرجو", Icon: GraduationCap },
  { slug: "model", label: "مدل مویی", Icon: User },
  { slug: "stylist", label: "استاد", Icon: Scissors },
  { slug: "admin", label: "مدیر", Icon: Shield },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside
      aria-label="پنل‌ها"
      className="float-card rounded-[1.75rem] border border-line bg-surface p-3 shadow-soft md:sticky md:top-28 md:p-4"
    >
      <p className="hidden px-3 pb-2 pt-1 text-xs font-bold text-muted md:block">پنل‌ها</p>
      <nav aria-label="ناوبری پنل‌ها">
        <ul className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
          {roles.map(({ slug, label, Icon }) => {
            const href = `/dashboard/${slug}`;
            const active = pathname === href;
            return (
              <li key={slug} className="shrink-0 md:shrink">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`focus-ring flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-2xl px-3.5 text-sm font-bold transition duration-200 ease-soft ${
                    active ? "bg-pine text-paper shadow-soft" : "text-ink-soft hover:bg-paper hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
