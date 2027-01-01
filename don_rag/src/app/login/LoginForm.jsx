"use client";
import { useActionState } from "react";
import { loginAction } from "./actions";
import { ErrorBox } from "@/components/ui";
export default function LoginForm() {
    const [state, action, pending] = useActionState(loginAction, {});
    return (<form action={action}>
      <ErrorBox message={state.error}/>
      <label className="label" htmlFor="username">Username</label>
      <input id="username" name="username" className="input" autoComplete="username" required autoFocus/>
      <label className="label" htmlFor="password" style={{ marginTop: ".8rem" }}>Password</label>
      <input id="password" name="password" type="password" className="input" autoComplete="current-password" required/>
      <button className="btn btn-primary" type="submit" disabled={pending} style={{ marginTop: "1rem", width: "100%" }}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>);
}
