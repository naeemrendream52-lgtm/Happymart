"use client";

import { useActionState } from "react";
import { signIn } from "@/app/admin/actions";

export function AdminSignIn() {
  const [state, action, pending] = useActionState(signIn, { error: "" });
  return (
    <form action={action} className="form-grid mt-6">
      <div className="field">
        <label htmlFor="admin-password">Admin password</label>
        <input className="input" id="admin-password" type="password" name="password" autoComplete="current-password" required maxLength={512} />
      </div>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="button" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
