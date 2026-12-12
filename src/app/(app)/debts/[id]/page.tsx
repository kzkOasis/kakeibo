import Link from "next/link";
import { notFound } from "next/navigation";
import { setDebtArchived } from "@/app/actions";
import { EditDebtForm, FixBalanceForm, RepayForm } from "@/components/DebtForms";
import { getDebts, getMembers, getSession, todayJST, yen } from "@/lib/data";

export default async function DebtPage({ params }: PageProps<"/debts/[id]">) {
  const { id } = await params;
  const { supabase } = await getSession();
  const [debts, members, { data: pays }] = await Promise.all([
    getDebts(true),
    getMembers(),
    supabase
      .from("transactions")
      .select("id, amount, occurred_on, memo, created_by")
      .eq("debt_id", id)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  const debt = debts.find((d) => d.id === id);
  if (!debt) notFound();
  const memberName = new Map(members.map((m) => [m.user_id, m.display_name]));

  return (
    <>
      <p className="small" style={{ margin: "0 0 8px" }}>
        <Link href="/debts" className="muted">
          ‹ 借金の一覧
        </Link>
      </p>
      <h1>{debt.name}</h1>

      <dl className="totals">
        <div>
          <dt>残高</dt>
          <dd>{debt.balance === 0 ? "完済" : yen(debt.balance)}</dd>
        </div>
        <div>
          <dt>借りた金額</dt>
          <dd>{yen(debt.principal)}</dd>
        </div>
        <div>
          <dt>返済の記録</dt>
          <dd>{yen(debt.repaid)}</dd>
        </div>
      </dl>
      {debt.adjustment !== 0 && (
        <p className="small muted">
          登録前の返済や利息の分として、残高を{yen(Math.abs(debt.adjustment))}円
          {debt.adjustment > 0 ? "増やして" : "減らして"}います。
        </p>
      )}

      {!debt.archived && (
        <section className="section">
          <h2>返済を記録</h2>
          <RepayForm debts={[debt]} fixedDebt={debt} defaultDate={todayJST()} />
        </section>
      )}

      <section className="section">
        <h2>返済の履歴</h2>
        {(pays ?? []).length === 0 ? (
          <p className="muted">まだ返済の記録はありません。</p>
        ) : (
          <table>
            <tbody>
              {(pays ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="muted" style={{ width: "1%", whiteSpace: "nowrap" }}>
                    {p.occurred_on.replaceAll("-", "/")}
                  </td>
                  <td>
                    <span className="small muted">
                      {[p.memo, p.created_by ? memberName.get(p.created_by) : null].filter(Boolean).join(" ・ ")}
                    </span>
                  </td>
                  <td className="num">{yen(p.amount)}</td>
                  <td className="num" style={{ width: "1%" }}>
                    <Link href={`/records/${p.id}`} className="link-btn">
                      編集
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="section">
        <h2>残高を明細書に合わせる</h2>
        <p className="small muted">
          返済額には利息も含まれるため、少しずつずれます。明細書の残高を入れると、その金額に合わせます。
        </p>
        <FixBalanceForm debt={debt} />
      </section>

      <section className="section">
        <h2>登録内容</h2>
        <EditDebtForm debt={debt} />
      </section>

      <section className="section">
        <form action={setDebtArchived.bind(null, debt.id, !debt.archived)}>
          <button className="btn" type="submit">
            {debt.archived ? "一覧に戻す" : "完済したので一覧から外す"}
          </button>
        </form>
      </section>
    </>
  );
}
