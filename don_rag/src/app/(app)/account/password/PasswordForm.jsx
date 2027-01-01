"use client";
import { useActionState } from "react";
import { ErrorBox } from "@/components/ui";
import { changePassword } from "./actions";
export default function PasswordForm() {
    const [state, action, pending] = useActionState(changePassword, {});
    return (<form action={action} className="card" style={{ maxWidth: "26rem" }}>
      <ErrorBox message={state.error}/>
      <label className="label" htmlFor="current">Current password</label>
      <input id="current" name="current" type="password" className="input" autoComplete="current-password" required/>
      <label className="label" htmlFor="next" style={{ marginTop: ".8rem" }}>New password (8+ characters)</label>
      <input id="next" name="next" type="password" className="input" autoComplete="new-password" required minLength={8}/>
      <label className="label" htmlFor="confirm" style={{ marginTop: ".8rem" }}>Repeat new password</label>
      <input id="confirm" name="confirm" type="password" className="input" autoComplete="new-password" required minLength={8}/>
      <button className="btn btn-primary" type="submit" disabled={pending} style={{ marginTop: "1rem" }}>{pending ? "Saving…" : "Change password"}</button>
    </form>);
}
