import type { FormState } from "@/app/actions";

export function Notice({ state }: { state: FormState }) {
  if (!state) return null;
  if (state.error)
    return (
      <p className="notice error" role="alert">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p className="notice" role="status">
        {state.ok}
      </p>
    );
  return null;
}
