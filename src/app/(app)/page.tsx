import Link from "next/link";
import { EntryForm } from "@/components/EntryForm";
import { MonthNav } from "@/components/MonthNav";
import { getCategories, getDebts, getTransactions, parseMonth, todayJST, yen } from "@/lib/data";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const month = parseMonth((await searchParams).m);
  const [allCategories, txs, debts] = await Promise.all([
    getCategories(true),
    getTransactions(month),
    getDebts(),
  ]);

  const spent = new Map<string, number>();
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    spent.set(t.category_id, (spent.get(t.category_id) ?? 0) + t.amount);
    if (t.kind === "income") income += t.amount;
    else expense += t.amount;
  }

  const rows = allCategories
    .filter((c) => c.kind === "expense" && (!c.archived || spent.has(c.id)))
    .map((c) => {
      const actual = spent.get(c.id) ?? 0;
      return { ...c, actual, remain: c.monthly_budget - actual };
    });
  const budgetTotal = rows.reduce((s, r) => s + r.monthly_budget, 0);
  const remainTotal = budgetTotal - expense;

  const today = todayJST();
  const defaultDate = today.startsWith(month.key) ? today : month.start;
  const activeCategories = allCategories.filter((c) => !c.archived);

  return (
    <>
      <MonthNav month={month} base="/" />

      <dl className="totals">
        <div>
          <dt>収入</dt>
          <dd>{yen(income)}</dd>
        </div>
        <div>
          <dt>支出</dt>
          <dd>{yen(expense)}</dd>
        </div>
        <div>
          <dt>収支</dt>
          <dd className={income - expense < 0 ? "over" : undefined}>
            {income - expense < 0 ? "−" : ""}
            {yen(Math.abs(income - expense))}
          </dd>
        </div>
      </dl>

      <section className="section">
        <h2>記録する</h2>
        <EntryForm categories={activeCategories} defaultDate={defaultDate} debts={debts} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>予算と実績</h2>
          <Link href="/settings" className="small muted">
            予算を変更
          </Link>
        </div>
        <table>
          <thead>
            <tr>
              <th>カテゴリ</th>
              <th className="num">予算</th>
              <th className="num">実績</th>
              <th className="num">残り</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const over = r.monthly_budget > 0 && r.remain < 0;
              const ratio = r.monthly_budget > 0 ? Math.min(r.actual / r.monthly_budget, 1) : 0;
              return (
                <tr key={r.id}>
                  <td>
                    <Link href={`/records?m=${month.key}&c=${r.id}`} style={{ textDecoration: "none" }}>
                      {r.name}
                    </Link>
                    {r.monthly_budget > 0 ? (
                      <div className={`bar${over ? " is-over" : ""}`} aria-hidden>
                        <span style={{ width: `${ratio * 100}%` }} />
                      </div>
                    ) : null}
                  </td>
                  <td className="num muted">{r.monthly_budget > 0 ? yen(r.monthly_budget) : "—"}</td>
                  <td className="num">{yen(r.actual)}</td>
                  <td className={`num${over ? " over" : ""}`}>
                    {r.monthly_budget === 0
                      ? ""
                      : over
                        ? `${yen(-r.remain)} 超過`
                        : yen(r.remain)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td>合計</td>
              <td className="num">{yen(budgetTotal)}</td>
              <td className="num">{yen(expense)}</td>
              <td className={`num${remainTotal < 0 ? " over" : ""}`}>
                {remainTotal < 0 ? `${yen(-remainTotal)} 超過` : yen(remainTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </section>
    </>
  );
}
