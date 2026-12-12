"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addDebt, addRepayment, fixDebtBalance, updateDebt, type FormState } from "@/app/actions";
import type { Debt } from "@/lib/data";
import { Notice } from "./Notice";

export function RepayForm({ debts, defaultDate, fixedDebt }: { debts: Debt[]; defaultDate: string; fixedDebt?: Debt }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addRepayment, null);
  const [debtId, setDebtId] = useState(fixedDebt?.id ?? debts[0]?.id ?? "");
  const current = debts.find((d) => d.id === debtId) ?? fixedDebt;
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && formRef.current) {
      (formRef.current.elements.namedItem("memo") as HTMLInputElement).value = "";
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="entry">
      {fixedDebt ? (
        <input type="hidden" name="debt_id" value={fixedDebt.id} />
      ) : (
        <div className="field">
          <label htmlFor="repay-debt">借金</label>
          <select id="repay-debt" name="debt_id" value={debtId} onChange={(e) => setDebtId(e.target.value)}>
            {debts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor="repay-amount">返済額(円)</label>
        <input
          id="repay-amount"
          name="amount"
          inputMode="numeric"
          required
          key={current?.id}
          defaultValue={current?.monthly_payment || ""}
        />
      </div>
      <div className="field">
        <label htmlFor="repay-date">日付</label>
        <input id="repay-date" name="occurred_on" type="date" required defaultValue={defaultDate} />
      </div>
      <div className="field">
        <label htmlFor="repay-memo">メモ(任意)</label>
        <input id="repay-memo" name="memo" type="text" />
      </div>
      <div className="full actions">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          返済を記録
        </button>
        <Notice state={state} />
      </div>
      <p className="full small muted" style={{ margin: 0 }}>
        返済は支出として「借金の返済」カテゴリに入り、今月の予算と実績にも反映されます。
      </p>
    </form>
  );
}

export function AddDebtForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addDebt, null);
  return (
    <form action={action} className="entry">
      <div className="field">
        <label htmlFor="debt-name">名前(例: 住宅ローン)</label>
        <input id="debt-name" name="name" type="text" required />
      </div>
      <div className="field">
        <label htmlFor="debt-principal">借りた金額(円)</label>
        <input id="debt-principal" name="principal" inputMode="numeric" required />
      </div>
      <div className="field">
        <label htmlFor="debt-balance">今の残高(任意)</label>
        <input id="debt-balance" name="balance" inputMode="numeric" />
      </div>
      <div className="field">
        <label htmlFor="debt-monthly">毎月の返済額(任意)</label>
        <input id="debt-monthly" name="monthly_payment" inputMode="numeric" defaultValue="0" />
      </div>
      <p className="full small muted" style={{ margin: "0 0 12px" }}>
        すでに返済中なら、明細書の今の残高を入れてください。空欄なら借りた金額と同じにします。
      </p>
      <div className="full actions">
        <button className="btn" type="submit" disabled={pending}>
          追加
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}

export function EditDebtForm({ debt }: { debt: Debt }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateDebt, null);
  return (
    <form action={action} className="entry">
      <input type="hidden" name="id" value={debt.id} />
      <div className="field full">
        <label htmlFor="edit-name">名前</label>
        <input id="edit-name" name="name" type="text" defaultValue={debt.name} required />
      </div>
      <div className="field">
        <label htmlFor="edit-principal">借りた金額(円)</label>
        <input id="edit-principal" name="principal" inputMode="numeric" defaultValue={debt.principal} required />
      </div>
      <div className="field">
        <label htmlFor="edit-monthly">毎月の返済額(円)</label>
        <input id="edit-monthly" name="monthly_payment" inputMode="numeric" defaultValue={debt.monthly_payment} />
      </div>
      <div className="full actions">
        <button className="btn" type="submit" disabled={pending}>
          保存
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}

export function FixBalanceForm({ debt }: { debt: Debt }) {
  const [state, action, pending] = useActionState<FormState, FormData>(fixDebtBalance, null);
  return (
    <form action={action} className="entry">
      <input type="hidden" name="id" value={debt.id} />
      <div className="field full">
        <label htmlFor="fix-balance">明細書に書かれた今の残高(円)</label>
        <div className="actions" style={{ flexWrap: "nowrap" }}>
          <input id="fix-balance" name="balance" inputMode="numeric" defaultValue={debt.balance} required />
          <button className="btn" type="submit" disabled={pending}>
            残高を直す
          </button>
        </div>
        <Notice state={state} />
      </div>
    </form>
  );
}
