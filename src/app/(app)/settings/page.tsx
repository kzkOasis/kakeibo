import { cancelInvite, signOut } from "@/app/actions";
import { AddCategoryForm, CategoryTable, InviteForm, ProfileForm } from "@/components/SettingsForms";
import { getCategories, getMembers, getSession } from "@/lib/data";

export default async function SettingsPage() {
  const { supabase, displayName, householdName, user } = await getSession();
  const [categories, members, invites] = await Promise.all([
    getCategories(true),
    getMembers(),
    supabase.from("invites").select("email").order("created_at"),
  ]);

  return (
    <>
      <h1>設定</h1>

      <section className="section">
        <h2>支出カテゴリと予算</h2>
        <p className="small muted">予算は毎月同じ金額です。0円のカテゴリは予算なしとして扱います。</p>
        <CategoryTable categories={categories.filter((c) => c.kind === "expense")} kind="expense" />
      </section>

      <section className="section">
        <h2>収入カテゴリ</h2>
        <CategoryTable categories={categories.filter((c) => c.kind === "income")} kind="income" />
      </section>

      <section className="section">
        <h2>カテゴリを追加</h2>
        <AddCategoryForm />
      </section>

      <section className="section">
        <h2>家族</h2>
        <table>
          <tbody>
            {members.map((m) => (
              <tr key={m.user_id}>
                <td colSpan={2}>
                  {m.display_name}
                  {m.user_id === user.id && <span className="muted small"> (あなた)</span>}
                </td>
              </tr>
            ))}
            {(invites.data ?? []).map((i) => (
              <tr key={i.email}>
                <td>
                  <span className="muted">{i.email}</span>
                  <span className="muted small"> 招待中</span>
                </td>
                <td className="num">
                  <form action={cancelInvite}>
                    <input type="hidden" name="email" value={i.email} />
                    <button className="link-btn danger" type="submit">
                      取り消す
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <InviteForm />
      </section>

      <section className="section">
        <h2>名前</h2>
        <ProfileForm displayName={displayName} householdName={householdName} />
      </section>

      <section className="section">
        <form action={signOut}>
          <button className="btn" type="submit">
            ログアウト
          </button>
        </form>
      </section>
    </>
  );
}
