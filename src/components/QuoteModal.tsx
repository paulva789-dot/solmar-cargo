import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { CONTACT, SERVICES } from "../data";
import { useI18n } from "../i18n";
import type { QuoteSeed } from "../types";

interface Form {
  name: string;
  email: string;
  service: string;
  from: string;
  to: string;
  details: string;
}

type Errors = Partial<Record<"name" | "email" | "from" | "to", string>>;

const EMPTY: Form = { name: "", email: "", service: SERVICES[0], from: "", to: "", details: "" };

/**
 * There is no backend: the form writes an email and opens the visitor's own email app.
 * Replace `submit` with a POST to your API to send from the page itself.
 */
export function QuoteModal({ open, seed, onClose }: { open: boolean; seed: QuoteSeed | null; onClose: () => void }) {
  const { t } = useI18n();
  const q = t.quote;
  const dialog = useRef<HTMLDialogElement | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [mail, setMail] = useState("");

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setForm((old) => ({ ...old, details: "", ...seed }));
      setErrors({});
      setMail("");
      d.showModal(); // keeps focus inside, closes on Escape
    }
    if (!open && d.open) d.close();
  }, [open, seed]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs: Errors = {};
    // In the order the fields appear, so focus goes to the first one that needs attention.
    if (!form.from.trim()) errs.from = q.errFrom;
    if (!form.to.trim()) errs.to = q.errTo;
    if (form.name.trim().length < 2) errs.name = q.errName;
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = q.errEmail;
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      e.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const service = t.services.items[form.service].title;
    const lines = [
      `${q.service}: ${service}`,
      `${q.origin}: ${form.from.trim()}`,
      `${q.destination}: ${form.to.trim()}`,
      form.details.trim(),
      "",
      form.name.trim(),
      form.email.trim(),
    ].filter((l, i) => l || i === 4);
    const href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(q.subject(service))}&body=${encodeURIComponent(lines.join("\n"))}`;
    setMail(href);
    window.location.href = href;
  };

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby="quote-title"
      onClose={onClose}
      onMouseDown={(e) => e.target === e.currentTarget && dialog.current?.close()}
    >
      <div className="modal__card">
        <button type="button" className="icon-btn modal__x" onClick={() => dialog.current?.close()} aria-label={q.close}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        {mail ? (
          <div className="modal__done" role="status">
            <h2 id="quote-title">{q.doneTitle}</h2>
            <p>{q.done(form.name.trim().split(" ")[0], form.email.trim())}</p>
            <a className="btn btn--line" href={mail}>
              {q.again}
            </a>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="quote-title">{q.title}</h2>
            <p className="muted">{q.sub}</p>
            <div className="grid2">
              <Field label={q.origin} error={errors.from}>
                <input name="from" value={form.from} onChange={(e) => set("from", e.target.value)} />
              </Field>
              <Field label={q.destination} error={errors.to}>
                <input name="to" value={form.to} onChange={(e) => set("to", e.target.value)} />
              </Field>
            </div>
            <Field label={q.service}>
              <select value={form.service} onChange={(e) => set("service", e.target.value)}>
                {SERVICES.map((id) => (
                  <option key={id} value={id}>
                    {t.services.items[id].title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={q.details}>
              <textarea rows={3} value={form.details} onChange={(e) => set("details", e.target.value)} />
            </Field>
            <div className="grid2">
              <Field label={q.name} error={errors.name}>
                <input name="name" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
              <Field label={q.email} error={errors.email}>
                <input name="email" type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
              </Field>
            </div>
            <button className="btn" type="submit">
              {q.submit}
            </button>
            <p className="muted small">{q.note}</p>
          </form>
        )}
      </div>
    </dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className={`field ${error ? "has-error" : ""}`}>
      <span>{label}</span>
      {children}
      {error && <em className="field-error">{error}</em>}
    </label>
  );
}
