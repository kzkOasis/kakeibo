"use client";

import { useActionState } from "react";
import { joinHousehold, type FormState } from "@/app/actions";
import { Notice } from "@/components/Notice";

export function WelcomeForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(joinHousehold, null);
  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="display_name">表示名(例: パパ、さくら)</label>
        <input id="display_name" name="display_name" type="text" required />
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        始める
      </button>
      <Notice state={state} />
    </form>
  );
}
