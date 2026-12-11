import Link from "next/link";
import { signOut } from "@/app/actions";
import { Nav } from "@/components/Nav";
import { getSession } from "@/lib/data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { householdName, displayName } = await getSession();
  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <Link href="/" className="site-title">
            {householdName}の家計簿
          </Link>
          <Nav />
          <form action={signOut} className="hide-sm">
            <span className="muted small">{displayName} </span>
            <button className="link-btn" type="submit">
              ログアウト
            </button>
          </form>
        </div>
      </header>
      <main className="wrap">{children}</main>
    </>
  );
}
