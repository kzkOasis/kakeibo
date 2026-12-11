import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WelcomeForm } from "./WelcomeForm";

export default async function WelcomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: member } = await supabase.from("members").select("user_id").eq("user_id", user.id).maybeSingle();
  if (member) redirect("/");

  return (
    <div className="auth">
      <h1>はじめに</h1>
      <p className="muted">
        家族の中での呼び名を決めてください。招待されている場合はその家計簿に参加し、そうでなければ新しい家計簿を作ります。
      </p>
      <WelcomeForm />
    </div>
  );
}
