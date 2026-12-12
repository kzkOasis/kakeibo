import Link from "next/link";
import { setDebtArchived } from "@/app/actions";
import { AddDebtForm, RepayForm } from "@/components/DebtForms";
import { getDebts, todayJST, yen } from "@/lib/data";

export default async function DebtsPage() {
  const all = await getDebts(true);
  const debts = all.filter((d) => !d.archived);
  const archived = all.filter((d) => d.archived);
  const total = debts.reduce((s, d) => s + d.balance, 0);
  const monthly = debts.reduce((s, d) => s + d.monthly_payment, 0);

  return (
    <>
      <h1>借金</h1>

      {debts.length > 0 && (
        <dl className="totals">
          <div>
            <dt>残高の合計</dt>
            <dd>{yen(total)}</dd>
          </div>
          <div>
            <dt>毎月の返済額</dt>
            <dd>{yen(monthly)}</dd>
          </div>
          <div>
            <dt>件数</dt>
            <dd>{debts.length}</dd>
          </div>
        </dl>
      )}

      <section className="section">
        <h2>返済の状況</h2>
        {debts.length === 0 ? (
          <p className="muted">まだ登録がありません。下の「借金を追加」から登録できます。</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>名前</th>
                <th className="num">残高</th>
                <th className="num hide-sm">借りた金額</th>
                <th className="num">返済済み</th>
              </tr>
            </thead>
            <tbody>
              {debts.map((d) => {
                const paidOff = d.principal - d.balance;
                const ratio = d.principal > 0 ? Math.min(Math.max(paidOff / d.principal, 0), 1) : 0;
                return (
                  <tr key={d.id}>
                    <td>
                      <Link href={`/debts/${d.id}`}>{d.name}</Link>
                      <div className="bar" aria-hidden>
                        <span style={{ width: `${ratio * 100}%` }} />
                      </div>
                    </td>
                    <td className="num">{d.balance === 0 ? "完済" : yen(d.balance)}</td>
                    <td className="num muted hide-sm">{yen(d.principal)}</td>
                    <td className="num">{Math.round(ratio * 100)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {debts.length > 0 && (
        <section className="section">
          <h2>返済を記録</h2>
          <RepayForm debts={debts} defaultDate={todayJST()} />
        </section>
      )}

      <section className="section">
        <h2>借金を追加</h2>
        <AddDebtForm />
      </section>

      {archived.length > 0 && (
        <section className="section">
          <h2>完済・非表示</h2>
          <table>
            <tbody>
              {archived.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link href={`/debts/${d.id}`} className="muted">
                      {d.name}
                    </Link>
                  </td>
                  <td className="num muted">{yen(d.repaid)} 返済</td>
                  <td className="num" style={{ width: "1%" }}>
                    <form action={setDebtArchived.bind(null, d.id, false)}>
                      <button className="link-btn" type="submit">
                        戻す
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
