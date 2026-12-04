// First run: drop a résumé → check what was read → short quiz built from the
// résumé → concerns → done. One question per screen, with a progress bar.
import { useMemo, useState, type ReactNode } from "react";
import { Chip, toList } from "../components/ui";
import { extractText } from "../lib/extractText";
import { parseResume, yearsOfExperience } from "../lib/parseResume";
import { rankRoles } from "../lib/roles";
import { sampleResumes } from "../sampleData";
import type { Resume, SearchProfile, Workplace } from "../types";

interface Props {
  profile: SearchProfile;
  onFinish: (profile: SearchProfile, resume: Resume | null) => void;
}

export const INDUSTRIES = ["SaaS / Enterprise", "Consumer apps", "Developer tools", "Fintech", "Healthtech", "Edtech", "AI / ML", "Climate & Energy", "E-commerce", "Media & Entertainment", "Big Tech", "Consulting", "Biotech", "Gaming", "Government / Public sector", "Nonprofit"];
export const SIZES = ["Startup (under 200)", "Mid-size (200–5,000)", "Large company (5,000+)"];
const SALARIES = [0, 60000, 80000, 100000, 120000, 150000];
const YEARS = [
  { v: 0, label: "Student / new grad" },
  { v: 1, label: "About 1 year" },
  { v: 2, label: "About 2 years" },
  { v: 3, label: "3–4 years" },
  { v: 5, label: "5+ years" },
];

export const CONCERNS: { id: string; label: string; harness: string }[] = [
  { id: "sponsorship", label: "Visa sponsorship", harness: "Jobs that don't sponsor are flagged and scored lower." },
  { id: "experience", label: "I may not have enough experience", harness: "Each job shows its years ask next to yours — stretch roles are flagged, not hidden." },
  { id: "noticed", label: "Getting noticed / getting interviews", harness: "Tailored résumé per job, plus people to reach out to at each company." },
  { id: "salary", label: "Salary and negotiation", harness: "Every job shows its salary range; ranges below your minimum are flagged." },
  { id: "interviews", label: "Doing well in interviews", harness: "An interview-prep tab for every company." },
  { id: "switch", label: "Changing careers or fields", harness: "Fit reasons show which of your skills carry over." },
  { id: "gaps", label: "Gaps or a short résumé", harness: "Tailoring leans on your projects and skills, not only job titles." },
  { id: "stability", label: "Layoffs / company stability", harness: "Company news in interview prep (live news arrives with the backend)." },
  { id: "balance", label: "Work-life balance", harness: "Saved to your profile; company reviews arrive with the backend." },
  { id: "tracking", label: "Keeping track of everything", harness: "One tracker with statuses, notes and new-match alerts." },
];

export function OnboardingView({ profile, onFinish }: Props) {
  const [resume, setResume] = useState<Resume | null>(null);
  const [usedSample, setUsedSample] = useState(false);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<SearchProfile>({ ...profile, roles: [], skills: [], concerns: [], concernsNote: "", companySizes: [] });

  const detected = useMemo(() => [...new Set(resume?.skills.flatMap((g) => g.keywords) ?? [])], [resume]);
  const roleGuesses = useMemo(() => rankRoles(detected), [detected]);
  const years = resume ? yearsOfExperience(resume) : 0;

  const accept = (r: Resume, sample = false) => {
    setResume(r);
    setUsedSample(sample);
    const y = yearsOfExperience(r);
    setP((x) => ({
      ...x,
      yearsExperience: YEARS.reduce((best, o) => (Math.abs(o.v - y) < Math.abs(best - y) ? o.v : best), 0),
      school: r.education[0]?.institution || x.school,
      pastEmployers: r.work.map((w) => w.name).filter(Boolean),
      locations: r.basics.location ? [r.basics.location] : x.locations,
    }));
    setStep(1);
  };

  const toggle = <K extends "roles" | "skills" | "industries" | "workplaces" | "companySizes" | "concerns">(k: K, v: SearchProfile[K][number]) =>
    setP((x) => {
      const list = x[k] as string[];
      return { ...x, [k]: list.includes(v as string) ? list.filter((i) => i !== v) : [...list, v] };
    });

  const quiz: { title: string; hint?: ReactNode; body: ReactNode }[] = [
    {
      title: "Which kinds of jobs do you want?",
      hint: "Picked from the skills on your résumé. Choose any number.",
      body: (
        <>
          <div className="options">
            {roleGuesses.map((g) => (
              <Option key={g.role} on={p.roles.includes(g.role)} onClick={() => toggle("roles", g.role)} sub={`You have: ${g.matched.slice(0, 5).join(", ")}`}>
                {g.role}
              </Option>
            ))}
          </div>
          <OtherInput label="Something else? (comma-separated)" onAdd={(v) => setP((x) => ({ ...x, roles: [...new Set([...x.roles, ...v])] }))} />
        </>
      ),
    },
    {
      title: "How much work experience do you have?",
      hint: resume ? `Your résumé shows about ${years} year${years === 1 ? "" : "s"} (internships included). Correct it if that's off.` : undefined,
      body: (
        <div className="options">
          {YEARS.map((o) => (
            <Option key={o.v} on={p.yearsExperience === o.v} onClick={() => setP({ ...p, yearsExperience: o.v })}>{o.label}</Option>
          ))}
        </div>
      ),
    },
    {
      title: "Which skills do you most want to use?",
      hint: "Found on your résumé. Pick your favorites — jobs using them rank higher.",
      body: (
        <div className="chip-options">
          {detected.map((s) => (
            <button key={s} className={p.skills.includes(s) ? "chip-btn on" : "chip-btn"} onClick={() => toggle("skills", s)}>{s}</button>
          ))}
          {detected.length === 0 && <p className="muted">No skills found — you can add them on the Résumés page later.</p>}
        </div>
      ),
    },
    {
      title: "Which industries interest you?",
      body: (
        <>
          <div className="chip-options">
            {INDUSTRIES.map((s) => (
              <button key={s} className={p.industries.includes(s) ? "chip-btn on" : "chip-btn"} onClick={() => toggle("industries", s)}>{s}</button>
            ))}
          </div>
          <OtherInput label="Another industry?" onAdd={(v) => setP((x) => ({ ...x, industries: [...new Set([...x.industries, ...v])] }))} />
        </>
      ),
    },
    {
      title: "Where do you want to work?",
      body: (
        <>
          <div className="options">
            {(["remote", "hybrid", "onsite"] as Workplace[]).map((w) => (
              <Option key={w} on={p.workplaces.includes(w)} onClick={() => toggle("workplaces", w)}>
                {{ remote: "Remote", hybrid: "Hybrid", onsite: "In the office" }[w]}
              </Option>
            ))}
          </div>
          <label className="field">
            Cities (comma-separated)
            <input defaultValue={p.locations.join(", ")} onBlur={(e) => setP({ ...p, locations: toList(e.target.value) })} placeholder="New York, NY, Austin, TX" />
          </label>
        </>
      ),
    },
    {
      title: "What's the lowest salary you'd accept?",
      hint: "Jobs whose whole range is below this get flagged.",
      body: (
        <div className="options">
          {SALARIES.map((s) => (
            <Option key={s} on={p.minSalary === s} onClick={() => setP({ ...p, minSalary: s })}>
              {s ? `$${s / 1000}k` : "Not sure yet"}
            </Option>
          ))}
        </div>
      ),
    },
    {
      title: "Do you need visa sponsorship?",
      body: (
        <div className="options">
          <Option on={p.needsSponsorship} onClick={() => setP({ ...p, needsSponsorship: true })}>Yes, now or in the future</Option>
          <Option on={!p.needsSponsorship} onClick={() => setP({ ...p, needsSponsorship: false })}>No</Option>
        </div>
      ),
    },
    {
      title: "What size of company?",
      hint: "Pick any, or none for no preference.",
      body: (
        <div className="options">
          {SIZES.map((s) => <Option key={s} on={p.companySizes.includes(s)} onClick={() => toggle("companySizes", s)}>{s}</Option>)}
        </div>
      ),
    },
    {
      title: "What worries you about this job search?",
      hint: "Pick all that apply. The harness changes what it shows you for each one.",
      body: (
        <>
          <div className="options">
            {CONCERNS.map((c) => <Option key={c.id} on={p.concerns.includes(c.id)} onClick={() => toggle("concerns", c.id)}>{c.label}</Option>)}
          </div>
          <label className="field">
            Anything else on your mind?
            <textarea rows={3} value={p.concernsNote} onChange={(e) => setP({ ...p, concernsNote: e.target.value })} />
          </label>
        </>
      ),
    },
  ];

  // Steps: 0 drop · 1 review · 2..(2+quiz-1) quiz · last = done
  const doneStep = 2 + quiz.length;

  return (
    <div className="onboarding">
      {step === 0 && <DropStep onResume={accept} onSample={() => accept(sampleResumes()[0]!, true)} />}

      {step === 1 && resume && (
        <ReviewStep resume={resume} years={years} sample={usedSample} onNext={() => setStep(2)} onBack={() => setStep(0)} />
      )}

      {step >= 2 && step < doneStep && (() => {
        const q = quiz[step - 2]!;
        const n = step - 1;
        return (
          <section className="card quiz">
            <div className="progress" aria-label={`Question ${n} of ${quiz.length}`}>
              <div style={{ width: `${(n / quiz.length) * 100}%` }} />
            </div>
            <p className="muted small">Question {n} of {quiz.length}</p>
            <h1>{q.title}</h1>
            {q.hint && <p className="muted">{q.hint}</p>}
            {q.body}
            <div className="quiz-nav">
              <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>Back</button>
              <button className="btn btn-primary" onClick={() => setStep(step + 1)}>{n === quiz.length ? "Finish" : "Next"}</button>
            </div>
          </section>
        );
      })()}

      {step === doneStep && (
        <section className="card quiz">
          <h1>✓ You're set up</h1>
          <ul className="checklist">
            <li className="ok">Résumé read{usedSample ? " (sample résumé — replace it on the Résumés page)" : ""}: {resume?.work.length ?? 0} jobs, {detected.length} skills</li>
            {p.roles.length > 0 && <li className="ok">Looking for: {p.roles.join(", ")}</li>}
            {p.industries.length > 0 && <li className="ok">Industries: {p.industries.join(", ")}</li>}
            <li className="ok">Fit scores now use your answers</li>
          </ul>
          {p.concerns.length > 0 && (
            <>
              <h3>Your concerns → what the harness does</h3>
              <ul className="concern-map">
                {CONCERNS.filter((c) => p.concerns.includes(c.id)).map((c) => (
                  <li key={c.id}><strong>{c.label}</strong><span>{c.harness}</span></li>
                ))}
              </ul>
            </>
          )}
          <div className="quiz-nav">
            <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>Back</button>
            <button className="btn btn-primary" onClick={() => onFinish({ ...p, onboarded: true }, resume)}>See my job matches →</button>
          </div>
        </section>
      )}
    </div>
  );
}

function Option({ on, onClick, sub, children }: { on: boolean; onClick: () => void; sub?: string; children: ReactNode }) {
  return (
    <button className={on ? "option on" : "option"} onClick={onClick} aria-pressed={on}>
      <span className="check">{on ? "✓" : ""}</span>
      <span>
        {children}
        {sub && <small>{sub}</small>}
      </span>
    </button>
  );
}

function OtherInput({ label, onAdd }: { label: string; onAdd: (v: string[]) => void }) {
  const [v, setV] = useState("");
  return (
    <form className="inline-form" onSubmit={(e) => { e.preventDefault(); onAdd(toList(v)); setV(""); }}>
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={label} aria-label={label} />
      <button className="btn btn-secondary" type="submit">Add</button>
    </form>
  );
}

function DropStep({ onResume, onSample }: { onResume: (r: Resume) => void; onSample: () => void }) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paste, setPaste] = useState<string | null>(null);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const text = await extractText(file);
      if (text.trim().length < 50) throw new Error("Couldn't find text in that file. If it's a scanned image, paste the text instead.");
      onResume(parseResume(text));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card quiz">
      <h1>Start with your résumé</h1>
      <p className="muted">Drop it below. It's read inside your browser: nothing is uploaded or saved, and it's erased when you close this tab.</p>
      <label
        className={over ? "dropzone over" : "dropzone"}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]); }}
      >
        <input type="file" accept=".pdf,.docx,.txt,.md,application/pdf" hidden onChange={(e) => void read(e.target.files?.[0])} />
        <strong>{busy ? "Reading your résumé…" : "Drop your résumé here"}</strong>
        <span className="muted">or click to choose a file · PDF, Word (.docx) or text</span>
      </label>
      {error && <p className="banner banner-error">{error}</p>}
      {paste === null ? (
        <p className="alt-links">
          <button className="linklike" onClick={() => setPaste("")}>Paste the text instead</button> ·{" "}
          <button className="linklike" onClick={onSample}>Just exploring? Use a sample résumé</button>
        </p>
      ) : (
        <div className="stack">
          <textarea rows={10} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste your whole résumé here…" />
          <div className="actions">
            <button className="btn btn-primary" disabled={paste.trim().length < 50} onClick={() => onResume(parseResume(paste))}>Read it</button>
            <button className="btn btn-secondary" onClick={() => setPaste(null)}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}

function ReviewStep({ resume: r, years, sample, onNext, onBack }: { resume: Resume; years: number; sample: boolean; onNext: () => void; onBack: () => void }) {
  const skills = [...new Set(r.skills.flatMap((g) => g.keywords))];
  return (
    <section className="card quiz">
      <h1>Here's what I found</h1>
      <p className="muted">{sample ? "This is the sample résumé." : "Check it looks right. You can fix any detail later on the Résumés page."}</p>
      <dl className="facts facts-wide">
        <div><dt>Name</dt><dd>{r.basics.name || "—"}</dd></div>
        <div><dt>Email</dt><dd>{r.basics.email || "—"}</dd></div>
        <div><dt>Location</dt><dd>{r.basics.location || "—"}</dd></div>
        <div><dt>Experience</dt><dd>about {years} year{years === 1 ? "" : "s"}</dd></div>
      </dl>
      <h3>Jobs ({r.work.length})</h3>
      <ul>{r.work.map((w, i) => <li key={i}>{[w.position, w.name].filter(Boolean).join(" — ") || "(untitled)"} <span className="muted">{w.startDate}{w.startDate ? ` → ${w.endDate || "now"}` : ""}</span></li>)}</ul>
      <h3>Education</h3>
      <ul>{r.education.map((e, i) => <li key={i}>{e.institution} {e.studyType && `— ${e.studyType}`}{e.area && `, ${e.area}`}</li>)}</ul>
      <h3>Skills ({skills.length})</h3>
      <div className="chips">{skills.map((s) => <Chip key={s} tone="good">{s}</Chip>)}</div>
      <div className="quiz-nav">
        <button className="btn btn-secondary" onClick={onBack}>Use a different file</button>
        <button className="btn btn-primary" onClick={onNext}>Looks right — start the quiz (9 quick questions)</button>
      </div>
    </section>
  );
}
