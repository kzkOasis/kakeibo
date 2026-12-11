"use client";

import { useActionState } from "react";
import {
  addCategory,
  inviteMember,
  saveBudgets,
  saveProfile,
  setCategoryArchived,
  type FormState,
} from "@/app/actions";
import type { Category, Kind } from "@/lib/data";
import { Notice } from "./Notice";

export function CategoryTable({ categories, kind }: { categories: Category[]; kind: Kind }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBudgets, null);
  const active = categories.filter((c) => !c.archived);
  const archived = categories.filter((c) => c.archived);
  const total = active.reduce((s, c) => s + c.monthly_budget, 0);

  return (
    <>
      <form action={action}>
        <table>
          <thead>
            <tr>
              <th>カテゴリ名</th>
              {kind === "expense" && <th className="num">毎月の予算(円)</th>}
              <th />
            </tr>
          </thead>
          <tbody>
            {active.map((c) => (
              <tr key={c.id}>
                <td>
                  <input type="text" name={`name_${c.id}`} defaultValue={c.name} aria-label="カテゴリ名" required />
                </td>
                {kind === "expense" && (
                  <td style={{ width: "40%" }}>
                    <input
                      name={`budget_${c.id}`}
                      inputMode="numeric"
                      defaultValue={c.monthly_budget}
                      aria-label={`${c.name}の予算`}
                    />
                  </td>
                )}
                <td className="num" style={{ width: "1%" }}>
                  <button
                    className="link-btn"
                    type="submit"
                    formAction={setCategoryArchived.bind(null, c.id, true)}
                    formNoValidate
                    title="使わなくなったカテゴリを一覧から外します。過去の記録は残ります。"
                  >
                    非表示
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          {kind === "expense" && (
            <tfoot>
              <tr>
                <td>合計</td>
                <td className="num">{total.toLocaleString("ja-JP")}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
        <div className="actions" style={{ marginTop: 12 }}>
          <button className={kind === "expense" ? "btn btn-primary" : "btn"} type="submit" disabled={pending}>
            保存する
          </button>
          <Notice state={state} />
        </div>
      </form>

      {archived.length > 0 && (
        <p className="small muted">
          非表示中:{" "}
          {archived.map((c, i) => (
            <span key={c.id}>
              {i > 0 && "、"}
              {c.name}
              <form action={setCategoryArchived.bind(null, c.id, false)} style={{ display: "inline" }}>
                <button className="link-btn" type="submit">
                  (戻す)
                </button>
              </form>
            </span>
          ))}
        </p>
      )}
    </>
  );
}

export function AddCategoryForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addCategory, null);
  return (
    <form action={action} className="entry">
      <div className="field">
        <label htmlFor="new-kind">種類</label>
        <select id="new-kind" name="kind" defaultValue="expense">
          <option value="expense">支出</option>
          <option value="income">収入</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="new-name">カテゴリ名</label>
        <input id="new-name" name="name" type="text" required />
      </div>
      <div className="field">
        <label htmlFor="new-budget">毎月の予算(支出のみ)</label>
        <input id="new-budget" name="monthly_budget" inputMode="numeric" defaultValue="0" />
      </div>
      <div className="field" style={{ alignSelf: "end" }}>
        <button className="btn" type="submit" disabled={pending}>
          追加する
        </button>
      </div>
      <div className="full">
        <Notice state={state} />
      </div>
    </form>
  );
}

export function InviteForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteMember, null);
  return (
    <form action={action} className="entry">
      <div className="field full">
        <label htmlFor="invite-email">招待する人のメールアドレス</label>
        <div className="actions" style={{ flexWrap: "nowrap" }}>
          <input id="invite-email" name="email" type="email" required />
          <button className="btn" type="submit" disabled={pending}>
            招待
          </button>
        </div>
        <Notice state={state} />
      </div>
    </form>
  );
}

export function ProfileForm({ displayName, householdName }: { displayName: string; householdName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, null);
  return (
    <form action={action} className="entry">
      <div className="field">
        <label htmlFor="household_name">家計簿の名前</label>
        <input id="household_name" name="household_name" type="text" defaultValue={householdName} required />
      </div>
      <div className="field">
        <label htmlFor="display_name">あなたの表示名</label>
        <input id="display_name" name="display_name" type="text" defaultValue={displayName} required />
      </div>
      <div className="full actions">
        <button className="btn" type="submit" disabled={pending}>
          保存する
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}
