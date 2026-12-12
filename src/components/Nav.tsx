"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "今月" },
  { href: "/records", label: "明細" },
  { href: "/debts", label: "借金" },
  { href: "/settings", label: "設定" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="メニュー">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
