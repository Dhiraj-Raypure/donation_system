"use client";
import { useActionState } from "react";
import { ErrorBox, Field } from "@/components/ui";
import { MARATHI_MONTHS, PAKSHA } from "@/lib/marathi-calendar";
function Select({ name, label, options, value, flag }) {
    return (<Field label={label} flag={flag}>
      <select className="input" name={name} defaultValue={value}>
        <option value="">—</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </Field>);
}
export default function DonationForm({ action, donorId, donorLabel, initial, masters, allowUnknownPayment, submitLabel }) {
    const [state, formAction, pending] = useActionState(action, {});
    const v = (k) => state.values?.[k] ?? initial[k] ?? "";
    const sel = (k, opts) => state.values ? state.values[k] ?? "" : initial[k] !== undefined ? initial[k] : String(opts.find((o) => o.isDefault)?.id ?? "");
    const pay = v("paymentMethod");
    return (<form action={formAction}>
      <ErrorBox message={state.error}/>
      <input type="hidden" name="donorId" value={donorId}/>
      <div className="card"><div className="muted">देणगीदाराचे नाव · Donor</div><strong>{donorLabel}</strong></div>
      <div className="card grid2">
        <Field label="पावती क्रमांक · Receipt no. *"><input className="input" name="receiptNumber" defaultValue={v("receiptNumber")} required/></Field>
        <Field label="पावती दिनांक · Receipt date *"><input className="input" type="date" name="receiptDate" defaultValue={v("receiptDate")} required/></Field>
        <Field label="Acc Date · Accounting date"><input className="input" type="date" name="accountingDate" defaultValue={v("accountingDate")}/></Field>
        <Field label="रक्कम · Amount *"><input className="input" name="amount" inputMode="decimal" defaultValue={v("amount")} required/></Field>
        <div>
          <span className="label">Payment *</span>
          <div className="row">
            <label><input type="radio" name="paymentMethod" value="CASH" defaultChecked={pay === "CASH"}/> ByCash</label>
            <label><input type="radio" name="paymentMethod" value="CHEQUE" defaultChecked={pay === "CHEQUE"}/> ByCheque</label>
            {allowUnknownPayment && <label><input type="radio" name="paymentMethod" value="UNKNOWN" defaultChecked={pay === "UNKNOWN"}/> Unknown (imported)</label>}
          </div>
        </div>
        <Field label="Cheque no. / reference" hint="Optional"><input className="input" name="paymentReference" defaultValue={v("paymentReference")}/></Field>
      </div>
      <div className="card grid2">
        <Select name="branchId" label="शाखा · Branch" options={masters.branch} value={sel("branchId", masters.branch)}/>
        <Select name="donationTypeId" label="देणगी प्रकार · Donation type" options={masters.donationType} value={sel("donationTypeId", masters.donationType)}/>
        <Select name="utilisationId" label="देणगी विनियोग · Utilisation" options={masters.utilisation} value={sel("utilisationId", masters.utilisation)}/>
        <Select name="reasonId" label="कारण · Reason" options={masters.reason} value={sel("reasonId", masters.reason)}/>
        <Select name="donationFormId" label="देणगी स्वरूप · Donation form" options={masters.donationForm} value={sel("donationFormId", masters.donationForm)}/>
        <Select name="sweetItemId" label="मिष्टान्न · Sweet dish" options={masters.sweetItem} value={sel("sweetItemId", masters.sweetItem)}/>
        <Select name="foodGoodsItemId" label="अन्नपदार्थ किंवा वस्तू · Food / goods" options={masters.foodGoodsItem} value={sel("foodGoodsItemId", masters.foodGoodsItem)}/>
        <Field label="विनियोग दिनांक · Utilisation date" flag><input className="input" type="date" name="utilisationDate" defaultValue={v("utilisationDate")}/></Field>
      </div>
      <div className="card">
        <span className="label">तिथी · Tithi <span className="flag">(provisional: the old screen has 4 dropdowns; only the first two are known)</span></span>
        <div className="grid2">
          <select className="input" name="tithiMonth" defaultValue={v("tithiMonth")} aria-label="Marathi month">
            <option value="">—</option>{MARATHI_MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select className="input" name="tithiPaksha" defaultValue={v("tithiPaksha")} aria-label="Paksha">
            <option value="">—</option>{PAKSHA.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input className="input" name="tithiThird" placeholder="तिथी (3)" defaultValue={v("tithiThird")}/>
          <input className="input" name="tithiFourth" placeholder="तिथी (4)" defaultValue={v("tithiFourth")}/>
        </div>
      </div>
      <div className="card"><Field label="Remarks"><textarea className="input" name="remarks" rows={2} defaultValue={v("remarks")}/></Field></div>
      <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
    </form>);
}
