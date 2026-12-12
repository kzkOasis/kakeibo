import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryForm } from "@/components/EntryForm";
import { getCategories, getDebts, getSession, type Transaction } from "@/lib/data";

export default async function EditRecordPage({ params }: PageProps<"/records/[id]">) {
  const { id } = await params;
  const { supabase } = await getSession();
  const { data } = await supabase
    .from("transactions")
    .select("id, category_id, kind, amount, occurred_on, memo, created_by, debt_id")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const tx = data as Transaction;
  const [categories, allDebts] = await Promise.all([getCategories(true), getDebts(true)]);
  const debts = allDebts.filter((d) => !d.archived || d.id === tx.debt_id);
  const usable = categories.filter((c) => !c.archived || c.id === tx.category_id);

  return (
    <>
      <h1>記録を編集</h1>
      <EntryForm categories={usable} defaultDate={tx.occurred_on} editing={tx} debts={debts} />
      <p>
        <Link href={`/records?m=${tx.occurred_on.slice(0, 7)}`} className="small muted">
          明細に戻る
        </Link>
      </p>
    </>
  );
}
