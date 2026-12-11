import Link from "next/link";
import { deleteTransaction } from "@/app/actions";
import { MonthNav } from "@/components/MonthNav";
import { getCategories, getMembers, getTransactions, parseMonth, yen } from "@/lib/data";

const WEEK = ["日", "月", "火", "水", "木", "金", "土"];

function dayLabel(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  const w = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
  return `${m}月${day}日(${WEEK[w]})`;
}

export default async function RecordsPage({ searchParams }: PageProps<"/records">) {
  const sp = await searchParams;
  const month = parseMonth(sp.m);
  const filter = typeof sp.c === "string" ? sp.c : undefined;
  const [categories, members, all] = await Promise.all([
    getCategories(true),
    getMembers(),
    getTransactions(month),
  ]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const memberName = new Map(members.map((m) => [m.user_id, m.display_name]));
  const txs = filter ? all.filter((t) => t.category_id === filter) : all;
  const total = txs.reduce((s, t) => s + (t.kind === "income" ? t.amount : -t.amount), 0);
  const back = `/records?m=${month.key}${filter ? `&c=${filter}` : ""}`;

  return (
    <>
      <MonthNav month={month} base="/records" />

      <section className="section">
        <div className="section-head">
          <h2>
            {filter ? `${catName.get(filter) ?? ""}の明細` : "明細"}
            <span className="muted small"> {txs.length}件</span>
          </h2>
          {filter && (
            <Link href={`/records?m=${month.key}`} className="small muted">
              すべて表示
            </Link>
          )}
        </div>

        {txs.length === 0 ? (
          <p className="muted">この月の記録はまだありません。「今月」の画面から記録できます。</p>
        ) : (
          <table>
            <tbody>
              {txs.flatMap((t, i) => {
                const out = [];
                if (i === 0 || txs[i - 1].occurred_on !== t.occurred_on) {
                  out.push(
                    <tr key={`d-${t.occurred_on}`} className="date-row">
                      <td colSpan={3}>{dayLabel(t.occurred_on)}</td>
                    </tr>,
                  );
                }
                out.push(
                  <tr key={t.id}>
                    <td>
                      {catName.get(t.category_id)}
                      <div className="muted small">
                        {[t.memo, t.created_by ? memberName.get(t.created_by) : null]
                          .filter(Boolean)
                          .join(" ・ ")}
                      </div>
                    </td>
                    <td className={`num${t.kind === "income" ? " income" : ""}`}>
                      {t.kind === "income" ? "+" : ""}
                      {yen(t.amount)}
                    </td>
                    <td className="num" style={{ width: "1%" }}>
                      <div className="actions" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
                        <Link href={`/records/${t.id}`} className="link-btn">
                          編集
                        </Link>
                        <form action={deleteTransaction}>
                          <input type="hidden" name="id" value={t.id} />
                          <input type="hidden" name="back" value={back} />
                          <button className="link-btn danger" type="submit">
                            削除
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>,
                );
                return out;
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>合計(収入 − 支出)</td>
                <td className={`num${total < 0 ? " over" : ""}`}>
                  {total < 0 ? "−" : ""}
                  {yen(Math.abs(total))}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        )}
      </section>
    </>
  );
}
