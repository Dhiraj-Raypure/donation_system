import Link from "next/link";
import { PAGE_SIZE } from "@/lib/format";
export function Field({ label, hint, flag, children }) {
    return (<div>
      <label className="label">
        {label} {flag && <span className="flag" title="Meaning not confirmed by the office">(provisional)</span>}
        {children}
      </label>
      {hint && <div className="hint">{hint}</div>}
    </div>);
}
export function ErrorBox({ message }) {
    return message ? <div className="err" role="alert">{message}</div> : null;
}
export function Pager({ page, total, basePath, params }) {
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const href = (p) => {
        const q = new URLSearchParams();
        for (const [k, v] of Object.entries(params))
            if (v)
                q.set(k, v);
        q.set("page", String(p));
        return `${basePath}?${q.toString()}`;
    };
    return (<div className="row" style={{ marginTop: "1rem" }}>
      {page > 1 ? <Link className="btn" href={href(page - 1)}>← Previous</Link> : null}
      <span className="muted">Page {page} of {pages} · {total} records</span>
      {page < pages ? <Link className="btn" href={href(page + 1)}>Next →</Link> : null}
    </div>);
}
