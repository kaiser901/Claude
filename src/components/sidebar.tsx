"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, PlusCircle, Upload, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Дашборд", icon: LayoutDashboard },
  { href: "/data", label: "Ввод данных", icon: PlusCircle },
  { href: "/import", label: "Импорт CSV/Excel", icon: Upload },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 z-20 flex h-auto flex-col border-line bg-surface lg:h-screen lg:border-r">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
          <TrendingUp className="h-5 w-5" strokeWidth={2.4} />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight">Метрика</div>
          <div className="text-[11px] text-ink-faint">панель бизнеса</div>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 scrollbar-none lg:mt-2 lg:flex-col lg:overflow-visible lg:pb-0">
        {NAV.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-ink-soft hover:bg-canvas hover:text-ink",
              )}
            >
              <Icon
                className={cn(
                  "h-[18px] w-[18px] transition-colors",
                  active ? "text-brand-600" : "text-ink-faint group-hover:text-ink-soft",
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto hidden px-5 py-4 lg:block">
        <div className="rounded-xl border border-line bg-canvas p-3.5">
          <div className="text-[13px] font-medium text-ink">ООО «СТК»</div>
          <div className="mt-0.5 text-[11px] text-ink-faint">Один аккаунт · ₽ RUB</div>
        </div>
      </div>
    </aside>
  );
}
