import { useState } from "react";
import { Section, TokenInput } from "../components/ui";
import { downloadResumePdf } from "../lib/pdf";
import type { Resume } from "../types";

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

/** The visitor's one résumé. Every match is scored against it. Changes save as you type. */
export function ResumeView({ resume: r, onChange }: { resume: Resume; onChange: (r: Resume) => void }) {
  const [busy, setBusy] = useState(false);
  const basics = (k: keyof Resume["basics"]) => ({
    value: r.basics[k],
    onChange: (e: { target: { value: string } }) => onChange({ ...r, basics: { ...r.basics, [k]: e.target.value } }),
  });

  return (
    <>
      <header className="page-head">
        <div className="title-row">
          <h1 className="large-title">My résumé</h1>
          <button className="btn btn-primary" disabled={busy} onClick={async () => {
            setBusy(true);
            try { await downloadResumePdf(r, `${r.basics.name || "Resume"}`); } finally { setBusy(false); }
          }}>{busy ? "Making PDF…" : "Download PDF"}</button>
        </div>
        <p className="subhead">Every match is scored against this. Changes save automatically. <a href="#/welcome">Upload a new file</a></p>
      </header>

      <div className="columns">
        <div>
          <Section title="Contact">
            <div className="form">
              <Field label="Name"><input {...basics("name")} /></Field>
              <Field label="Email"><input type="email" {...basics("email")} /></Field>
              <Field label="Phone"><input type="tel" {...basics("phone")} /></Field>
              <Field label="Location"><input {...basics("location")} /></Field>
              <Field label="LinkedIn or website"><input {...basics("url")} /></Field>
            </div>
          </Section>

          <Section title="Summary">
            <textarea className="bare" rows={3} {...basics("summary")} placeholder="One or two sentences about what you do best." />
          </Section>

          <Section title="Skills">
            <div className="form">
              {r.skills.map((g, i) => (
                <Field key={i} label={g.name}>
                  <TokenInput
                    values={g.keywords}
                    placeholder="Add a skill"
                    onChange={(keywords) => onChange({ ...r, skills: r.skills.map((x, j) => (j === i ? { ...x, keywords } : x)) })}
                  />
                </Field>
              ))}
              {r.skills.length === 0 && (
                <button className="btn btn-plain" onClick={() => onChange({ ...r, skills: [{ name: "Skills", keywords: [] }] })}>+ Add skills</button>
              )}
            </div>
          </Section>
        </div>

        <div>
          <Section
            title="Experience"
            aside={<button className="btn btn-plain btn-sm" onClick={() => onChange({ ...r, work: [{ name: "", position: "", startDate: "", endDate: "", highlights: [] }, ...r.work] })}>+ Add</button>}
          >
            {r.work.map((w, i) => {
              const setW = (nw: typeof w) => onChange({ ...r, work: r.work.map((x, j) => (j === i ? nw : x)) });
              return (
                <div key={i} className="form entry">
                  <div className="form-2">
                    <Field label="Role"><input value={w.position} onChange={(e) => setW({ ...w, position: e.target.value })} /></Field>
                    <Field label="Company"><input value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} /></Field>
                    <Field label="Start"><input value={w.startDate} onChange={(e) => setW({ ...w, startDate: e.target.value })} placeholder="2025-06" /></Field>
                    <Field label="End"><input value={w.endDate} onChange={(e) => setW({ ...w, endDate: e.target.value })} placeholder="Leave empty if current" /></Field>
                  </div>
                  <Field label="Bullet points (one per line)">
                    <textarea rows={4} defaultValue={w.highlights.join("\n")} onBlur={(e) => setW({ ...w, highlights: lines(e.target.value) })} />
                  </Field>
                  <button className="btn btn-plain btn-sm danger" onClick={() => onChange({ ...r, work: r.work.filter((_, j) => j !== i) })}>Remove</button>
                </div>
              );
            })}
            {r.work.length === 0 && <p className="pad muted">No experience yet.</p>}
          </Section>

          <Section title="Education">
            {r.education.map((ed, i) => {
              const setE = (ne: typeof ed) => onChange({ ...r, education: r.education.map((x, j) => (j === i ? ne : x)) });
              return (
                <div key={i} className="form entry form-2">
                  <Field label="School"><input value={ed.institution} onChange={(e) => setE({ ...ed, institution: e.target.value })} /></Field>
                  <Field label="Graduation"><input value={ed.endDate} onChange={(e) => setE({ ...ed, endDate: e.target.value })} /></Field>
                  <Field label="Degree"><input value={ed.studyType} onChange={(e) => setE({ ...ed, studyType: e.target.value })} /></Field>
                  <Field label="Field of study"><input value={ed.area} onChange={(e) => setE({ ...ed, area: e.target.value })} /></Field>
                </div>
              );
            })}
          </Section>
        </div>
      </div>
    </>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}
