import { useState, type ReactNode } from "react";
import type { Sponsorship } from "../types";

/* ---------- Fit score ---------- */

export function fitLabel(score: number): string {
  // How qualified the résumé makes the user, not how much they'd like the job.
  if (score >= 80) return "Strong match";
  if (score >= 65) return "Good match";
  if (score >= 50) return "Some gaps";
  return "Big gaps";
}
const tone = (score: number) => (score >= 65 ? "good" : score >= 50 ? "ok" : "low");

/** Circular score, like an Activity ring. */
export function FitRing({ score, size = 44, label }: { score: number; size?: number; label?: string }) {
  const stroke = size >= 64 ? 6 : 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={`ring ring-${tone(score)}`} style={{ width: size, height: size }} role="img" aria-label={`${label ?? "Fit"} ${score} of 100`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} className="ring-value" strokeWidth={stroke} fill="none"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span style={{ fontSize: size >= 64 ? 22 : 14 }}>{score}</span>
    </div>
  );
}

/* ---------- Controls ---------- */

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} className={value === o.value ? "on" : ""} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count !== undefined && o.count > 0 && <span className="seg-count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="switch-row">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden />
    </label>
  );
}

/** Editable list of words: chips with ×, plus a field to add more. */
export function TokenInput({ values, onChange, placeholder }: { values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const next = toList(draft).filter((v) => !values.includes(v));
    if (next.length) onChange([...values, ...next]);
    setDraft("");
  };
  return (
    <div className="tokens">
      {values.map((v) => (
        <span key={v} className="token">
          {v}
          <button aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>×</button>
        </span>
      ))}
      <input
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
        onBlur={add}
      />
    </div>
  );
}

/** Multi-select chips for a fixed set of options. */
export function ChoiceChips({ options, values, onChange }: { options: { value: string; label: string }[]; values: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="chip-options">
      {options.map((o) => {
        const on = values.includes(o.value);
        return (
          <button key={o.value} className={on ? "chip-btn on" : "chip-btn"} aria-pressed={on}
            onClick={() => onChange(on ? values.filter((v) => v !== o.value) : [...values, o.value])}>
            {on && <span aria-hidden>✓ </span>}{o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Small display pieces ---------- */

export function Chip({ children, tone }: { children: ReactNode; tone?: "good" | "missing" | "plain" }) {
  return <span className={`chip chip-${tone ?? "plain"}`}>{children}</span>;
}

export function SponsorshipTag({ value }: { value: Sponsorship }) {
  const text = { yes: "Sponsors visas", no: "No sponsorship", unknown: "Sponsorship not stated" }[value];
  return <span className={`pill pill-${value}`}>{text}</span>;
}

export function salary(min?: number, max?: number): string {
  const k = (n: number) => `$${Math.round(n / 1000)}k`;
  if (min && max) return `${k(min)}–${k(max)}`;
  if (min) return `${k(min)}+`;
  if (max) return `up to ${k(max)}`;
  return "Salary not listed";
}

export function SampleNote({ children }: { children: ReactNode }) {
  return <p className="footnote">{children}</p>;
}

export function Section({ title, aside, children }: { title?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      {(title || aside) && (
        <div className="section-head">
          {title && <h2>{title}</h2>}
          {aside}
        </div>
      )}
      <div className="group">{children}</div>
    </section>
  );
}

export function Icon({ name }: { name: "matches" | "resume" | "prefs" | "chevron" | "plus" | "back" }) {
  const paths: Record<string, ReactNode> = {
    matches: <><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18" /></>,
    resume: <><path d="M6 3h8l4 4v12.5A1.5 1.5 0 0 1 16.5 21h-10A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3Z" /><path d="M14 3v4h4M8.5 12h7M8.5 15.5h7" /></>,
    prefs: <><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>,
    chevron: <path d="m9 6 6 6-6 6" />,
    back: <path d="m15 6-6 6 6 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
  };
  return (
    <svg className="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths[name]}
    </svg>
  );
}

/** Comma-separated text ↔ string list, for simple form fields. */
export const toList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
