# 家計簿

家族で共有して使う、シンプルな家計簿Webアプリです。

- 収入・支出の記録(日付・金額・カテゴリ・メモ・入力した人)
- カテゴリごとの毎月の予算と、今月の実績の比較(予実管理)
- 月ごとの明細(編集・削除)
- メールアドレスで家族を招待して、同じ家計簿を共有

技術構成: Next.js(App Router) + Supabase(認証・Postgres) 。Vercel での公開を想定しています。

## 手元で動かす

Docker が必要です。

```bash
npm install
npx supabase start          # ローカルの Supabase を起動し、マイグレーションを適用
cp .env.example .env.local  # `npx supabase status` の API URL と anon key を書く
npm run dev                 # http://localhost:3000
```

ローカルではメール確認なしで登録できます。

## 本番に出す(Supabase + Vercel)

1. Supabase でプロジェクトを作り、`supabase/migrations/` の SQL を実行する
   (`npx supabase link` → `npx supabase db push` でも可)
2. Supabase の Authentication > URL Configuration で Site URL を公開URLにし、
   Redirect URLs に `https://<公開URL>/auth/confirm` を追加する
3. Vercel にこのリポジトリをつなぎ、環境変数
   `NEXT_PUBLIC_SUPABASE_URL` `NEXT_PUBLIC_SUPABASE_ANON_KEY` `NEXT_PUBLIC_SITE_URL` を設定する

## 使い方

1. 最初の人が登録すると、既定のカテゴリ付きで家計簿ができます
2. 「設定」で予算を調整し、家族のメールアドレスを招待します
3. 招待された人がそのメールアドレスで登録すると、同じ家計簿に参加します

## 仕様メモ(最初の版の割り切り)

- 予算はカテゴリごとに「毎月同じ金額」。月ごとに変える機能はまだありません
- 1人が参加できる家計簿は1つ
- 金額は円の整数
