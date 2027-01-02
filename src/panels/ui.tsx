import { useId, type ButtonHTMLAttributes, type ReactNode } from "react";

export const inputClass =
  "min-h-11 w-full rounded-lg border border-field bg-white px-3 text-sm placeholder:text-muted/70";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "link" | "danger" }) {
  const look = {
    primary: "rounded-btn bg-primary px-4 text-white enabled:hover:brightness-95 disabled:opacity-50",
    outline: "rounded-btn border border-line bg-white px-4 hover:bg-page",
    link: "text-primary hover:underline",
    danger: "text-bad-ink hover:underline",
  }[variant];
  return <button type="button" className={`min-h-11 text-sm font-medium ${look} ${className}`} {...props} />;
}

export type Tone = "ok" | "warn" | "bad";

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  const look = {
    ok: "bg-ok-bg text-ok-ink",
    warn: "bg-warn-bg text-warn-ink",
    bad: "bg-bad-bg text-bad-ink",
  }[tone];
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${look}`}>{children}</span>;
}

export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
  className = "",
}: {
  label: string;
  value: T | "";
  onChange: (v: T) => void;
  options: [T, string][];
  className?: string;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)} className={`${inputClass} text-ink ${className}`}>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );
}

/** A full-width row that opens something, with its state on the right. */
export function RowButton({ text, why, badge, onClick }: { text: string; why: string; badge?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center justify-between gap-4 border-t border-line px-5 py-2 text-left -outline-offset-2 hover:bg-page">
      <span className="min-w-0">
        <span className="block font-medium break-words">{text}</span>
        <span className="break-words text-muted">{why}</span>
      </span>
      {badge}
    </button>
  );
}

/** Table on wide screens, stacked label/value rows on phones. */
export function DataTable({ columns, rows }: { columns: string[]; rows: { key: string; cells: ReactNode[] }[] }) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-white">
      <table className="w-full text-left max-md:block">
        <thead className="bg-page/50 text-xs uppercase max-md:hidden">
          <tr>{columns.map((c, i) => <th key={i} scope="col" className="h-10 px-4 font-medium">{c || <span className="sr-only">Actions</span>}</th>)}</tr>
        </thead>
        <tbody className="max-md:block">
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-line max-md:block max-md:px-4 max-md:py-3 max-md:first:border-t-0">
              {r.cells.map((cell, i) => (
                <td key={i} className="h-14 px-4 max-md:flex max-md:h-auto max-md:min-h-8 max-md:items-center max-md:justify-between max-md:gap-4 max-md:px-0">
                  {columns[i] && <span aria-hidden className="shrink-0 text-[13px] text-muted md:hidden">{columns[i]}</span>}
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PageTitle({ title, sub, action }: { title: string; sub: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 basis-80">
        <h1 className="text-[28px] leading-tight font-semibold">{title}</h1>
        <p className="mt-1.5 max-w-[68ch] text-muted">{sub}</p>
      </div>
      {action}
    </div>
  );
}

export function Card({ title, sub, children }: { title?: string; sub?: string; children: ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-white p-5">
      {title && <h2 className="text-base font-semibold">{title}</h2>}
      {sub && <p className="mt-0.5 text-muted">{sub}</p>}
      <div className={title ? "mt-4 flex flex-col gap-5" : "flex flex-col gap-5"}>{children}</div>
    </section>
  );
}

export function TextField({
  label,
  hint,
  value,
  onChange,
  placeholder,
  rows,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  const id = useId();
  const shared = {
    id,
    value,
    placeholder,
    "aria-describedby": hint ? `${id}-hint` : undefined,
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      {rows ? (
        <textarea {...shared} rows={rows} onChange={(e) => onChange(e.target.value)} className={`${inputClass} py-2.5`} />
      ) : (
        <input {...shared} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      )}
      {hint && <p id={`${id}-hint`} className="mt-1 text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="text-muted">{hint}</span>}
      </span>
      <Toggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-11 shrink-0 items-center"
    >
      <span className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-primary" : "bg-field"}`}>
        <span
          className={`absolute top-0.5 left-0 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

/** Grid of mutually exclusive choices. */
export function Choices<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`min-h-11 rounded-btn bg-white px-3 font-medium ${ring(value === v)}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export const ring = (on: boolean) => (on ? "ring-2 ring-primary" : "ring-1 ring-line hover:ring-field");

/** Compact single-row switcher for toolbars and tabs. */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 rounded-btn border border-line bg-white p-[3px]">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`min-h-9 rounded-[11px] px-3.5 font-medium ${
            value === v ? "bg-tint text-tint-ink" : "hover:bg-page"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
