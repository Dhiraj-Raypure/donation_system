"use client";
import { useActionState } from "react";
import { ErrorBox, Field } from "@/components/ui";
export default function DonorForm({ action, initial, cities, states, canSeeSensitive, submitLabel }) {
    const [state, formAction, pending] = useActionState(action, {});
    const v = (k) => state.values?.[k] ?? initial[k] ?? "";
    const defOf = (o) => String(o.find((x) => x.isDefault)?.id ?? "");
    // After a failed submit keep exactly what was chosen; on a fresh "new donor" form pre-select the default.
    const pick = (k, o) => (state.values ? state.values[k] ?? "" : initial[k] ?? defOf(o));
    return (<form action={formAction}>
      <ErrorBox message={state.error}/>
      <div className="card grid2">
        <Field label="पहिल नाव · First name *"><input className="input" name="firstName" defaultValue={v("firstName")} required/></Field>
        <Field label="वडीलांचे नाव · Father's name"><input className="input" name="middleName" defaultValue={v("middleName")}/></Field>
        <Field label="आडनाव · Surname"><input className="input" name="lastName" defaultValue={v("lastName")}/></Field>
        <Field label="गाव · Village / city">
          <select className="input" name="cityId" defaultValue={pick("cityId", cities)}>
            <option value="">—</option>{cities.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </Field>
        <Field label="राज्य · State">
          <select className="input" name="stateId" defaultValue={pick("stateId", states)}>
            <option value="">—</option>{states.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </Field>
        <Field label="पिनकोड · PIN code"><input className="input" name="pincode" inputMode="numeric" defaultValue={v("pincode")}/></Field>
        <Field label="निमित · Nimitta" flag><input className="input" name="nimitta" defaultValue={v("nimitta")}/></Field>
        <div style={{ gridColumn: "1 / -1" }}>
          <Field label="पत्ता · Address"><textarea className="input" name="address" rows={3} defaultValue={v("address")}/></Field>
        </div>
      </div>
      <div className="card grid2">
        <Field label="फोन नंबर · Phone" hint={canSeeSensitive ? undefined : "Restricted: leave blank to keep the existing number."}>
          <input className="input" name="phone" inputMode="tel" defaultValue={canSeeSensitive ? v("phone") : state.values?.phone ?? ""}/>
        </Field>
        <Field label="PAN" hint={canSeeSensitive ? undefined : "Restricted: leave blank to keep the existing PAN."}>
          <input className="input" name="pan" defaultValue={canSeeSensitive ? v("pan") : state.values?.pan ?? ""} autoComplete="off"/>
        </Field>
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
    </form>);
}
