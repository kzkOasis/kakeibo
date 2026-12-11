"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type FormState } from "@/app/actions";
import { Notice } from "@/components/Notice";

export default function LoginPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [inState, inAction, inPending] = useActionState<FormState, FormData>(signIn, null);
  const [upState, upAction, upPending] = useActionState<FormState, FormData>(signUp, null);
  const isUp = mode === "up";

  return (
    <div className="auth">
      <h1>家計簿</h1>
      <p className="muted">{isUp ? "はじめて使う方の登録" : "ログイン"}</p>
      <form action={isUp ? upAction : inAction}>
        <div className="field">
          <label htmlFor="email">メールアドレス</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="password">パスワード{isUp && "(8文字以上)"}</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isUp ? "new-password" : "current-password"}
            required
          />
        </div>
        <div className="actions">
          <button className="btn btn-primary" type="submit" disabled={inPending || upPending}>
            {isUp ? "登録する" : "ログイン"}
          </button>
          <button className="link-btn" type="button" onClick={() => setMode(isUp ? "in" : "up")}>
            {isUp ? "ログインに戻る" : "はじめての方はこちら"}
          </button>
        </div>
        <Notice state={isUp ? upState : inState} />
      </form>
    </div>
  );
}
