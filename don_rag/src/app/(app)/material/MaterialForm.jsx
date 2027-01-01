"use client";
import { useActionState } from "react";
import { ErrorBox, Field } from "@/components/ui";
import { MATERIAL_CATEGORIES, MATERIAL_ROWS } from "@/lib/material";
export default function MaterialForm({ action, donorId, donorLabel, today }) {
    const [state, formAction, pending] = useActionState(action, {});
    const v = (k, d = "") => state.values?.[k] ?? d;
    return (<form action={formAction}>
      <ErrorBox message={state.error}/>
      <input type="hidden" name="donorId" value={donorId}/>
      <div className="card"><div className="muted">Donor</div><strong>{donorLabel}</strong></div>
      <div className="card grid2">
        <Field label="Receipt no. *"><input className="input" name="receiptNumber" defaultValue={v("receiptNumber")} required/></Field>
        <Field label="Receipt date *"><input className="input" type="date" name="receiptDate" defaultValue={v("receiptDate", today)} required/></Field>
        <Field label="Amount" flag hint="Optional. Meaning of this amount is not confirmed."><input className="input" name="amount" inputMode="decimal" defaultValue={v("amount")}/></Field>
        <Field label="Note"><input className="input" name="note" maxLength={100} defaultValue={v("note")}/></Field>
      </div>
      <div className="card">
        <span className="label">Items <span className="flag">(provisional categories, taken from the old vastu table)</span></span>
        {Array.from({ length: MATERIAL_ROWS }, (_, i) => (<div key={i} className="row" style={{ marginBottom: ".5rem" }}>
            <select className="input" style={{ maxWidth: "11rem" }} name={`itemCategory_${i}`} defaultValue={v(`itemCategory_${i}`)} aria-label={`Category ${i + 1}`}>
              <option value="">Category…</option>
              {MATERIAL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input className="input" style={{ flex: 1, minWidth: "12rem" }} name={`itemDescription_${i}`} maxLength={250} placeholder="Description" defaultValue={v(`itemDescription_${i}`)}/>
          </div>))}
      </div>
      <div className="card"><Field label="Remarks"><input className="input" name="remarks" maxLength={50} defaultValue={v("remarks")}/></Field></div>
      <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>);
}
