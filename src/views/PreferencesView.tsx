import { useState } from "react";
import { ChoiceChips, Section, Switch, TokenInput } from "../components/ui";
import type { Store } from "../storage/store";
import type { SearchProfile, Workplace } from "../types";
import { CONCERNS, INDUSTRIES, SIZES } from "./OnboardingView";
import { Field } from "./ResumeView";

interface Props {
  profile: SearchProfile;
  onChange: (p: SearchProfile) => void;
  store: Store;
  onClearAll: () => void;
}

/** What the user is looking for. Stays the same until they change it here. */
export function PreferencesView({ profile: p, onChange, store, onClearAll }: Props) {
  const [msg, setMsg] = useState<string | null>(null);
  const set = <K extends keyof SearchProfile>(k: K) => (v: SearchProfile[K]) => onChange({ ...p, [k]: v });

  return (
    <>
      <header className="page-head">
        <h1 className="large-title">Preferences</h1>
        <p className="subhead">Your matches are scored with these. They stay the same until you change them. Changes save automatically.</p>
      </header>

      <div className="columns">
        <div>
          <Section title="The job">
            <div className="form">
              <Field label="Roles you want"><TokenInput values={p.roles} onChange={set("roles")} placeholder="Add a role" /></Field>
              <Field label="Skills you want to use"><TokenInput values={p.skills} onChange={set("skills")} placeholder="Add a skill" /></Field>
              <Field label="Industries">
                <ChoiceChips options={[...new Set([...INDUSTRIES, ...p.industries])].map((v) => ({ value: v, label: v }))} values={p.industries} onChange={set("industries")} />
              </Field>
              <Field label="Company size">
                <ChoiceChips options={SIZES.map((v) => ({ value: v, label: v }))} values={p.companySizes} onChange={set("companySizes")} />
              </Field>
            </div>
          </Section>

          <Section title="Where">
            <div className="form">
              <Field label="Work style">
                <ChoiceChips
                  options={[{ value: "remote", label: "Remote" }, { value: "hybrid", label: "Hybrid" }, { value: "onsite", label: "In the office" }]}
                  values={p.workplaces}
                  onChange={(v) => onChange({ ...p, workplaces: v as Workplace[] })}
                />
              </Field>
              <Field label="Cities"><TokenInput values={p.locations} onChange={set("locations")} placeholder="Add a city" /></Field>
            </div>
          </Section>
        </div>

        <div>
          <Section title="Must-haves">
            <div className="form">
              <Switch label="I need visa sponsorship" checked={p.needsSponsorship} onChange={set("needsSponsorship")} />
              <Field label="Lowest salary you'd accept">
                <div className="input-prefix"><span>$</span>
                  <input inputMode="numeric" value={p.minSalary || ""} placeholder="Not set" onChange={(e) => onChange({ ...p, minSalary: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                </div>
              </Field>
              <Field label="Years of experience">
                <input inputMode="numeric" value={p.yearsExperience} onChange={(e) => onChange({ ...p, yearsExperience: Number(e.target.value) || 0 })} />
              </Field>
            </div>
          </Section>

          <Section title="For finding people">
            <div className="form">
              <Field label="School"><input value={p.school} onChange={(e) => onChange({ ...p, school: e.target.value })} /></Field>
              <Field label="Past employers"><TokenInput values={p.pastEmployers} onChange={set("pastEmployers")} placeholder="Add a company" /></Field>
            </div>
          </Section>

          <Section title="Your concerns">
            <div className="form">
              <ChoiceChips options={CONCERNS.map((c) => ({ value: c.id, label: c.label }))} values={p.concerns} onChange={set("concerns")} />
              <textarea rows={2} value={p.concernsNote} onChange={(e) => onChange({ ...p, concernsNote: e.target.value })} placeholder="Anything else on your mind" />
            </div>
          </Section>

          <Section title="Your data">
            <div className="pad stack">
              <p className="muted small">Nothing is stored on a server or on this device. Your data is erased when you close this tab. Download a backup to pick up where you left off next time.</p>
              <div className="actions">
                <button className="btn btn-secondary btn-sm" onClick={async () => {
                  const blob = new Blob([JSON.stringify(await store.exportAll(), null, 2)], { type: "application/json" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = `job-search-backup-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                }}>Download backup</button>
                <label className="btn btn-secondary btn-sm">
                  Restore backup
                  <input type="file" accept="application/json" hidden onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try { await store.importAll(JSON.parse(await file.text())); location.reload(); }
                    catch (err) { setMsg(`Not restored: ${String(err)}`); }
                  }} />
                </label>
                <a className="btn btn-plain btn-sm" href="#/welcome">Redo setup</a>
                <button className="btn btn-plain btn-sm danger" onClick={() => {
                  if (confirm("Erase your résumé, matches and preferences now?")) onClearAll();
                }}>Erase everything</button>
              </div>
              {msg && <p className="banner banner-error">{msg}</p>}
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}
