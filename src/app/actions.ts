"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession, type Kind } from "@/lib/data";

export type FormState = { error?: string; ok?: string } | null;

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? "").trim();
}

function parseAmount(raw: string) {
  const n = Number(raw.replace(/[,，円\s]/g, ""));
  return Number.isInteger(n) && n > 0 ? n : null;
}

/* ---------- 認証 ---------- */

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: str(fd, "email"),
    password: String(fd.get("password") ?? ""),
  });
  if (error) return { error: "メールアドレスかパスワードが違います。" };
  redirect("/");
}

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { error: "パスワードは8文字以上にしてください。" };
  const h = await headers();
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ||
    h.get("origin") ||
    `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { data, error } = await supabase.auth.signUp({
    email: str(fd, "email"),
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) return { error: `登録できませんでした: ${error.message}` };
  if (!data.session) {
    return { ok: "確認メールを送りました。メール内のリンクを開くと登録が完了します。" };
  }
  redirect("/welcome");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function joinHousehold(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("join_or_create_household", {
    p_display_name: str(fd, "display_name"),
  });
  if (error) return { error: `始められませんでした: ${error.message}` };
  redirect("/");
}

/* ---------- 収支 ---------- */

export async function addTransaction(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user, householdId } = await getSession();
  const amount = parseAmount(str(fd, "amount"));
  if (!amount) return { error: "金額を1円以上の整数で入れてください。" };
  const kind = str(fd, "kind") as Kind;
  const category_id = str(fd, "category_id");
  if (!category_id) return { error: "カテゴリを選んでください。" };
  const occurred_on = str(fd, "occurred_on");

  const { error } = await supabase.from("transactions").insert({
    household_id: householdId,
    category_id,
    kind,
    amount,
    occurred_on,
    memo: str(fd, "memo"),
    created_by: user.id,
    debt_id: kind === "expense" ? str(fd, "debt_id") || null : null,
  });
  if (error) return { error: `保存できませんでした: ${error.message}` };
  revalidatePath("/", "layout");
  return { ok: `${amount.toLocaleString("ja-JP")}円を記録しました。` };
}

export async function updateTransaction(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await getSession();
  const amount = parseAmount(str(fd, "amount"));
  if (!amount) return { error: "金額を1円以上の整数で入れてください。" };
  const { error } = await supabase
    .from("transactions")
    .update({
      kind: str(fd, "kind"),
      category_id: str(fd, "category_id"),
      amount,
      occurred_on: str(fd, "occurred_on"),
      memo: str(fd, "memo"),
      debt_id: str(fd, "kind") === "expense" ? str(fd, "debt_id") || null : null,
    })
    .eq("id", str(fd, "id"));
  if (error) return { error: `保存できませんでした: ${error.message}` };
  revalidatePath("/", "layout");
  redirect(`/records?m=${str(fd, "occurred_on").slice(0, 7)}`);
}

export async function deleteTransaction(fd: FormData) {
  const { supabase } = await getSession();
  await supabase.from("transactions").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  const back = str(fd, "back");
  if (back) redirect(back);
}

/* ---------- 設定 ---------- */

export async function saveBudgets(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await getSession();
  const updates: { id: string; name: string; monthly_budget: number }[] = [];
  for (const [key, value] of fd.entries()) {
    const m = key.match(/^name_(.+)$/);
    if (!m) continue;
    const id = m[1];
    const name = String(value).trim();
    const budgetRaw = str(fd, `budget_${id}`) || "0";
    const budget = Number(budgetRaw.replace(/[,，円\s]/g, ""));
    if (!name) return { error: "カテゴリ名が空の行があります。" };
    if (!Number.isInteger(budget) || budget < 0) {
      return { error: `「${name}」の予算は0以上の整数で入れてください。` };
    }
    updates.push({ id, name, monthly_budget: budget });
  }
  for (const u of updates) {
    const { error } = await supabase
      .from("categories")
      .update({ name: u.name, monthly_budget: u.monthly_budget })
      .eq("id", u.id);
    if (error) return { error: `保存できませんでした: ${error.message}` };
  }
  revalidatePath("/", "layout");
  return { ok: "保存しました。" };
}

export async function addCategory(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, householdId } = await getSession();
  const name = str(fd, "name");
  const kind = str(fd, "kind") as Kind;
  if (!name) return { error: "カテゴリ名を入れてください。" };
  const budget = Number(str(fd, "monthly_budget").replace(/[,，円\s]/g, "") || "0");
  if (!Number.isInteger(budget) || budget < 0) return { error: "予算は0以上の整数で入れてください。" };
  const { data: last } = await supabase
    .from("categories")
    .select("sort_order")
    .eq("kind", kind)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("categories").insert({
    household_id: householdId,
    kind,
    name,
    monthly_budget: kind === "expense" ? budget : 0,
    sort_order: (last?.sort_order ?? 0) + 10,
  });
  if (error) return { error: `追加できませんでした: ${error.message}` };
  revalidatePath("/", "layout");
  return { ok: `「${name}」を追加しました。` };
}

export async function setCategoryArchived(id: string, archived: boolean) {
  const { supabase } = await getSession();
  await supabase.from("categories").update({ archived }).eq("id", id);
  revalidatePath("/", "layout");
}

export async function inviteMember(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, householdId } = await getSession();
  const email = str(fd, "email").toLowerCase();
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) return { error: "メールアドレスを確認してください。" };
  const { error } = await supabase
    .from("invites")
    .upsert({ household_id: householdId, email }, { onConflict: "household_id,email" });
  if (error) return { error: `招待できませんでした: ${error.message}` };
  revalidatePath("/settings");
  return { ok: `${email} を招待しました。このアドレスで新規登録すると、この家計簿に参加します。` };
}

export async function cancelInvite(fd: FormData) {
  const { supabase } = await getSession();
  await supabase.from("invites").delete().eq("email", str(fd, "email"));
  revalidatePath("/settings");
}

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user, householdId } = await getSession();
  const displayName = str(fd, "display_name");
  const householdName = str(fd, "household_name");
  if (!displayName || !householdName) return { error: "空欄があります。" };
  const r1 = await supabase.from("members").update({ display_name: displayName }).eq("user_id", user.id);
  const r2 = await supabase.from("households").update({ name: householdName }).eq("id", householdId);
  const err = r1.error ?? r2.error;
  if (err) return { error: `保存できませんでした: ${err.message}` };
  revalidatePath("/", "layout");
  return { ok: "保存しました。" };
}

/* ---------- 借金 ---------- */

const REPAY_CATEGORY = "借金の返済";

function parseYen(raw: string) {
  const n = Number(raw.replace(/[,，円\s]/g, "") || "0");
  return Number.isInteger(n) ? n : null;
}

export async function addDebt(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, householdId } = await getSession();
  const name = str(fd, "name");
  const principal = parseYen(str(fd, "principal"));
  const balance = str(fd, "balance") ? parseYen(str(fd, "balance")) : principal;
  const monthly = parseYen(str(fd, "monthly_payment"));
  if (!name) return { error: "名前を入れてください。" };
  if (!principal || principal <= 0) return { error: "借りた金額を1円以上で入れてください。" };
  if (balance === null || balance < 0) return { error: "今の残高は0以上の整数で入れてください。" };
  if (monthly === null || monthly < 0) return { error: "毎月の返済額は0以上の整数で入れてください。" };
  const { error } = await supabase.from("debts").insert({
    household_id: householdId,
    name,
    principal,
    adjustment: balance - principal,
    monthly_payment: monthly,
  });
  if (error) return { error: `追加できませんでした: ${error.message}` };
  revalidatePath("/", "layout");
  return { ok: `「${name}」を追加しました。` };
}

async function repayCategoryId(): Promise<string | null> {
  const { supabase, householdId } = await getSession();
  const { data } = await supabase
    .from("categories")
    .select("id, archived")
    .eq("kind", "expense")
    .eq("name", REPAY_CATEGORY)
    .limit(1)
    .maybeSingle();
  if (data) {
    if (data.archived) await supabase.from("categories").update({ archived: false }).eq("id", data.id);
    return data.id;
  }
  const { data: created } = await supabase
    .from("categories")
    .insert({ household_id: householdId, kind: "expense", name: REPAY_CATEGORY, sort_order: 95 })
    .select("id")
    .single();
  return created?.id ?? null;
}

export async function addRepayment(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user, householdId } = await getSession();
  const debtId = str(fd, "debt_id");
  const amount = parseAmount(str(fd, "amount"));
  if (!debtId) return { error: "借金を選んでください。" };
  if (!amount) return { error: "金額を1円以上の整数で入れてください。" };
  const categoryId = await repayCategoryId();
  if (!categoryId) return { error: "返済のカテゴリを用意できませんでした。" };
  const { error } = await supabase.from("transactions").insert({
    household_id: householdId,
    category_id: categoryId,
    kind: "expense",
    amount,
    occurred_on: str(fd, "occurred_on"),
    memo: str(fd, "memo"),
    created_by: user.id,
    debt_id: debtId,
  });
  if (error) return { error: `保存できませんでした: ${error.message}` };
  revalidatePath("/", "layout");
  return { ok: `${amount.toLocaleString("ja-JP")}円の返済を記録しました。` };
}

export async function updateDebt(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await getSession();
  const id = str(fd, "id");
  const name = str(fd, "name");
  const principal = parseYen(str(fd, "principal"));
  const monthly = parseYen(str(fd, "monthly_payment"));
  if (!name) return { error: "名前を入れてください。" };
  if (!principal || principal <= 0) return { error: "借りた金額を1円以上で入れてください。" };
  if (monthly === null || monthly < 0) return { error: "毎月の返済額は0以上の整数で入れてください。" };
  const { error } = await supabase
    .from("debts")
    .update({ name, principal, monthly_payment: monthly })
    .eq("id", id);
  if (error) return { error: `保存できませんでした: ${error.message}` };
  revalidatePath("/", "layout");
  return { ok: "保存しました。" };
}

/** 明細書の残高に合わせる: 手動修正額を逆算して保存 */
export async function fixDebtBalance(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await getSession();
  const id = str(fd, "id");
  const actual = parseYen(str(fd, "balance"));
  if (actual === null || actual < 0) return { error: "残高は0以上の整数で入れてください。" };
  const [{ data: debt }, { data: pays }] = await Promise.all([
    supabase.from("debts").select("principal").eq("id", id).single(),
    supabase.from("transactions").select("amount").eq("debt_id", id),
  ]);
  if (!debt) return { error: "見つかりませんでした。" };
  const repaid = (pays ?? []).reduce((s, p) => s + (p.amount as number), 0);
  const { error } = await supabase
    .from("debts")
    .update({ adjustment: actual - debt.principal + repaid })
    .eq("id", id);
  if (error) return { error: `保存できませんでした: ${error.message}` };
  revalidatePath("/", "layout");
  return { ok: `残高を${actual.toLocaleString("ja-JP")}円に直しました。` };
}

export async function setDebtArchived(id: string, archived: boolean) {
  const { supabase } = await getSession();
  await supabase.from("debts").update({ archived }).eq("id", id);
  revalidatePath("/", "layout");
}
