import Link from "next/link";
import type { Month } from "@/lib/data";

export function MonthNav({ month, base }: { month: Month; base: string }) {
  return (
    <div className="month-nav">
      <Link href={`${base}?m=${month.prev.key}`} aria-label="前の月">
        ‹ 前月
      </Link>
      <h1>{month.label}</h1>
      <Link href={`${base}?m=${month.next.key}`} aria-label="次の月">
        翌月 ›
      </Link>
    </div>
  );
}
