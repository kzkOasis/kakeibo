"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addTransaction, updateTransaction, type FormState } from "@/app/actions";
import type { Category, Debt, Kind, Transaction } from "@/lib/data";
import { Notice } from "./Notice";

type Props = {
  categories: Category[];
  defaultDate: string;
  editing?: Transaction;
  debts?: Debt[];
};

export function EntryForm({ categories, defaultDate, editing, debts = [] }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    editing ? updateTransaction : addTransaction,
    null,
  );
  const [kind, setKind] = useState<Kind>(editing?.kind ?? "expense");
  const formRef = useRef<HTMLFormElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const options = categories.filter((c) => c.kind === kind);

  // 追加に成功したら金額とメモだけ空にして、続けて入力できるようにする
  useEffect(() => {
    if (!editing && state?.ok && formRef.current) {
      const f = formRef.current;
      (f.elements.namedItem("amount") as HTMLInputElement).value = "";
      (f.elements.namedItem("memo") as HTMLInputElement).value = "";
      amountRef.current?.focus();
    }
  }, [state, editing]);

  return (
    <form ref={formRef} action={action} className="entry">
      {editing && <input type="hidden" name="id" value={editing.id} />}
      <div className="field full">
        <div className="segmented" role="radiogroup" aria-label="種類">
          <label>
            <input
              type="radio"
              name="kind"
              value="expense"
              checked={kind === "expense"}
              onChange={() => setKind("expense")}
            />
            <span>支出</span>
          </label>
          <label>
            <input
              type="radio"
              name="kind"
              value="income"
              checked={kind === "income"}
              onChange={() => setKind("income")}
            />
            <span>収入</span>
          </label>
        </div>
      </div>
      <div className="field">
        <label htmlFor="amount">金額(円)</label>
        <input
          ref={amountRef}
          id="amount"
          name="amount"
          inputMode="numeric"
          autoComplete="off"
          required
          defaultValue={editing?.amount}
        />
      </div>
      <div className="field">
        <label htmlFor="category_id">カテゴリ</label>
        <select
          id="category_id"
          name="category_id"
          key={kind}
          defaultValue={editing?.kind === kind ? editing.category_id : options[0]?.id}
          required
        >
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="occurred_on">日付</label>
        <input
          id="occurred_on"
          name="occurred_on"
          type="date"
          required
          defaultValue={editing?.occurred_on ?? defaultDate}
        />
      </div>
      <div className="field">
        <label htmlFor="memo">メモ(任意)</label>
        <input id="memo" name="memo" type="text" defaultValue={editing?.memo} />
      </div>
      {kind === "expense" && debts.length > 0 && (
        <div className="field">
          <label htmlFor="debt_id">借金の返済なら(任意)</label>
          <select id="debt_id" name="debt_id" defaultValue={editing?.debt_id ?? ""}>
            <option value="">返済ではない</option>
            {debts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="full actions">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {editing ? "保存する" : "記録する"}
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}
