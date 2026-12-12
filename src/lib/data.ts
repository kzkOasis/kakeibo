import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Kind = "expense" | "income";

export type Category = {
  id: string;
  kind: Kind;
  name: string;
  monthly_budget: number;
  sort_order: number;
  archived: boolean;
};

export type Transaction = {
  id: string;
  category_id: string;
  kind: Kind;
  amount: number;
  occurred_on: string;
  memo: string;
  created_by: string | null;
  debt_id: string | null;
};

export type Debt = {
  id: string;
  name: string;
  principal: number;
  adjustment: number;
  monthly_payment: number;
  archived: boolean;
  repaid: number;
  balance: number;
};

export type Member = { user_id: string; display_name: string };

/** ログイン済みで世帯に所属していることを保証して返す */
export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: member } = await supabase
    .from("members")
    .select("household_id, display_name, households(name)")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!member) redirect("/welcome");

  const household = member.households as unknown as { name: string } | null;
  return {
    supabase,
    user,
    householdId: member.household_id as string,
    householdName: household?.name ?? "わが家",
    displayName: member.display_name as string,
  };
}

export async function getCategories(includeArchived = false) {
  const { supabase } = await getSession();
  let q = supabase
    .from("categories")
    .select("id, kind, name, monthly_budget, sort_order, archived")
    .order("kind", { ascending: false })
    .order("sort_order")
    .order("created_at");
  if (!includeArchived) q = q.eq("archived", false);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function getMembers() {
  const { supabase } = await getSession();
  const { data, error } = await supabase
    .from("members")
    .select("user_id, display_name")
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as Member[];
}

export async function getTransactions(month: Month) {
  const { supabase } = await getSession();
  const { data, error } = await supabase
    .from("transactions")
    .select("id, category_id, kind, amount, occurred_on, memo, created_by, debt_id")
    .gte("occurred_on", month.start)
    .lt("occurred_on", month.next.start)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Transaction[];
}

/** 借金と、返済済み額・残高 */
export async function getDebts(includeArchived = false) {
  const { supabase } = await getSession();
  let q = supabase
    .from("debts")
    .select("id, name, principal, adjustment, monthly_payment, archived")
    .order("created_at");
  if (!includeArchived) q = q.eq("archived", false);
  const [{ data, error }, { data: pays, error: e2 }] = await Promise.all([
    q,
    supabase.from("transactions").select("debt_id, amount").not("debt_id", "is", null),
  ]);
  if (error) throw error;
  if (e2) throw e2;
  const repaid = new Map<string, number>();
  for (const p of pays ?? []) {
    repaid.set(p.debt_id as string, (repaid.get(p.debt_id as string) ?? 0) + (p.amount as number));
  }
  return (data ?? []).map((d) => {
    const r = repaid.get(d.id) ?? 0;
    return { ...d, repaid: r, balance: Math.max(d.principal + d.adjustment - r, 0) } as Debt;
  });
}

/* ---------- 月の扱い ---------- */

export type Month = {
  key: string; // 2026-12
  label: string; // 2026年12月
  start: string; // 2026-12-01
  prev: { key: string };
  next: { key: string; start: string };
};

function ym(y: number, m: number) {
  const d = new Date(Date.UTC(y, m - 1, 1));
  const yy = d.getUTCFullYear();
  const mm = d.getUTCMonth() + 1;
  return { y: yy, m: mm, key: `${yy}-${String(mm).padStart(2, "0")}` };
}

/** 日本時間の今日 (YYYY-MM-DD) */
export function todayJST() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());
}

export function parseMonth(param?: string | string[]): Month {
  const raw = Array.isArray(param) ? param[0] : param;
  let y: number, m: number;
  const match = raw?.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    y = Number(match[1]);
    m = Number(match[2]);
  } else {
    const [ty, tm] = todayJST().split("-");
    y = Number(ty);
    m = Number(tm);
  }
  const cur = ym(y, m);
  const prev = ym(cur.y, cur.m - 1);
  const next = ym(cur.y, cur.m + 1);
  return {
    key: cur.key,
    label: `${cur.y}年${cur.m}月`,
    start: `${cur.key}-01`,
    prev: { key: prev.key },
    next: { key: next.key, start: `${next.key}-01` },
  };
}

export function yen(n: number) {
  return n.toLocaleString("ja-JP");
}
