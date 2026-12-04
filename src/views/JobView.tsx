import { useState } from "react";
import { Chip, FitRing, Icon, SampleNote, Section, Segmented, SponsorshipTag, fitLabel, salary } from "../components/ui";
import { applySuggestions, fitScore, matchResume, suggestionsFor } from "../lib/match";
import { downloadResumePdf } from "../lib/pdf";
import type { Job, JobStatus, Resume, SearchProfile, Suggestion } from "../types";

interface Props {
  job: Job;
  resume: Resume;
  profile: SearchProfile;
  onChange: (job: Job) => void;
}

type Tab = "overview" | "resume" | "people" | "prep";

const STATUS: { value: JobStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "saved", label: "Saved" },
  { value: "applied", label: "Applied" },
  { value: "interview", label: "Interviewing" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Not moving forward" },
];

export function JobView({ job, resume, profile, onChange }: Props) {
  const [tab, setTab] = useState<Tab>("overview");
  const match = matchResume(resume, job);
  const fit = fitScore(job, profile, match, resume);
  const suggestions = job.suggestions[resume.id] ?? suggestionsFor(resume, job);
  const pending = suggestions.filter((s) => s.state === "pending").length;

  return (
    <>
      <a href="#/" className="back"><Icon name="back" />Matches</a>

      <header className="job-hero">
        <div className="job-hero-text">
          <p className="eyebrow">{job.company} · {job.industry}{job.sample && " · sample"}</p>
          <h1 className="title-1">{job.title}</h1>
          <p className="subhead">{job.location} · {cap(job.workplace)} · {salary(job.salaryMin, job.salaryMax)}</p>
        </div>
        <div className="job-hero-score">
          <FitRing score={fit.score} size={72} />
          <span className="muted small">{fitLabel(fit.score)}</span>
        </div>
      </header>

      <div className="hero-actions">
        <button className="btn btn-primary" onClick={() => setTab("resume")}>
          Tailor my résumé{pending > 0 && <span className="btn-badge">{pending}</span>}
        </button>
        {job.url && <a className="btn btn-secondary" href={job.url} target="_blank" rel="noreferrer">View listing ↗</a>}
        <label className="status-picker">
          <span className="sr-only">Status</span>
          <select value={job.status} onChange={(e) => onChange({ ...job, status: e.target.value as JobStatus })}>
            {STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </div>

      <Segmented
        label="Job sections"
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "Overview" },
          { value: "resume", label: "Résumé", count: pending },
          { value: "people", label: "People", count: job.contacts.length },
          { value: "prep", label: "Prep & apply" },
        ]}
      />

      <div className="tab-body" key={tab}>
        {tab === "overview" && <Overview job={job} fit={fit} match={match} onChange={onChange} />}
        {tab === "resume" && <Tailor job={job} resume={resume} suggestions={suggestions} onChange={onChange} />}
        {tab === "people" && <People job={job} profile={profile} />}
        {tab === "prep" && <Prep job={job} onChange={onChange} />}
      </div>
    </>
  );
}

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function Overview({ job, fit, match, onChange }: {
  job: Job;
  fit: ReturnType<typeof fitScore>;
  match: ReturnType<typeof matchResume>;
  onChange: (j: Job) => void;
}) {
  const all = [...job.requiredSkills, ...job.niceSkills];
  return (
    <div className="columns">
      <div>
        <Section title="How your experience matches">
          <div className="fit-parts">
            {fit.parts.map((p) => (
              <div key={p.key} className="fit-part">
                <div className="fit-part-head"><span>{p.label}</span><span className="muted small">{p.detail}</span></div>
                <div className="meter"><div style={{ width: `${p.score}%` }} /></div>
              </div>
            ))}
          </div>
          <ul className="checklist">
            {fit.reasons.map((r) => <li key={r} className="ok">{r}</li>)}
            {fit.concerns.map((r) => <li key={r} className="warn">{r}</li>)}
          </ul>
        </Section>

        {fit.flags.length > 0 && (
          <Section title="Before you apply">
            <ul className="checklist">
              {fit.flags.map((r) => <li key={r} className="warn">{r}</li>)}
            </ul>
          </Section>
        )}

        {all.length > 0 && <Section title="Skills" aside={<span className="muted small">You have {match.matched.length} of {all.length}</span>}>
          <div className="pad">
            <div className="chips">
              {job.requiredSkills.map((s) => <Chip key={s} tone={match.matched.includes(s) ? "good" : "missing"}>{s}</Chip>)}
            </div>
            {job.niceSkills.length > 0 && (
              <>
                <p className="label">Nice to have</p>
                <div className="chips">
                  {job.niceSkills.map((s) => <Chip key={s} tone={match.matched.includes(s) ? "good" : "missing"}>{s}</Chip>)}
                </div>
              </>
            )}
            <p className="legend"><span className="dot dot-good" />On your résumé <span className="dot dot-missing" />Missing</p>
          </div>
        </Section>}

        <Section title="About the role">
          <p className="pad" style={{ whiteSpace: "pre-line" }}>{job.description}</p>
          {job.description.endsWith("…") && job.url && (
            <p className="pad" style={{ paddingTop: 0 }}><a href={job.url} target="_blank" rel="noreferrer">Read the full listing ↗</a></p>
          )}
        </Section>
      </div>

      <div>
        <Section title="Details">
          <dl className="kv">
            <div><dt>Salary</dt><dd>{salary(job.salaryMin, job.salaryMax)}</dd></div>
            <div><dt>Experience</dt><dd>{job.yearsRequired}+ years</dd></div>
            <div><dt>Industry</dt><dd>{job.industry}</dd></div>
            <div><dt>Sponsorship</dt><dd><SponsorshipTag value={job.sponsorship} /></dd></div>
            {job.sponsorshipNote && <p className="kv-note">{job.sponsorshipNote}</p>}
            <div><dt>Found</dt><dd>{job.foundAt}</dd></div>
          </dl>
        </Section>

        <Section title="Notes">
          <textarea className="bare" rows={4} value={job.notes} onChange={(e) => onChange({ ...job, notes: e.target.value })} placeholder="Referral, deadline, recruiter's name…" />
        </Section>
      </div>
    </div>
  );
}

function Tailor({ job, resume, suggestions, onChange }: { job: Job; resume: Resume; suggestions: Suggestion[]; onChange: (j: Job) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const tailored = applySuggestions(resume, suggestions);
  const before = matchResume(resume, job).score;
  const after = matchResume(tailored, job).score;
  const reviewed = suggestions.filter((s) => s.state !== "pending").length;

  const setSuggestion = (s: Suggestion) =>
    onChange({ ...job, suggestions: { ...job.suggestions, [resume.id]: suggestions.map((x) => (x.id === s.id ? s : x)) } });

  return (
    <div className="columns">
      <div>
        <Section title="Suggested edits" aside={suggestions.length > 0 && <span className="muted small">{reviewed} of {suggestions.length} reviewed</span>}>
          {suggestions.length === 0 && <p className="pad muted">Your résumé already lists every skill this job asks for.</p>}
          {suggestions.map((s) => (
            <div key={s.id} className={`suggestion is-${s.state}`}>
              <p className="label">{where(s, resume)}</p>
              {editing === s.id ? (
                <textarea rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
              ) : (
                <div className="diff">
                  {s.original && <p className="del">{s.original}</p>}
                  <p className="ins">{s.original ? "" : "+ "}{s.edited ?? s.proposed}{s.edited && <em className="muted"> · your wording</em>}</p>
                </div>
              )}
              {s.state === "pending" && editing !== s.id && <p className="reason">{s.reason}</p>}
              <div className="actions">
                {editing === s.id ? (
                  <>
                    <button className="btn btn-primary btn-sm" onClick={() => { setSuggestion({ ...s, edited: draft, state: "accepted" }); setEditing(null); }}>Save</button>
                    <button className="btn btn-plain btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                  </>
                ) : s.state === "pending" ? (
                  <>
                    <button className="btn btn-primary btn-sm" onClick={() => setSuggestion({ ...s, state: "accepted" })}>Accept</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setEditing(s.id); setDraft(s.edited ?? s.proposed); }}>Edit</button>
                    <button className="btn btn-plain btn-sm" onClick={() => setSuggestion({ ...s, state: "rejected" })}>Skip</button>
                  </>
                ) : (
                  <>
                    <span className={`state state-${s.state}`}>{s.state === "accepted" ? "✓ Added" : "Skipped"}</span>
                    <button className="btn btn-plain btn-sm" onClick={() => setSuggestion({ ...s, state: "pending" })}>Undo</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </Section>
      </div>

      <div className="sticky-col">
        <Section title="Résumé match">
          <div className="pad">
            <div className="score-compare">
              <div><span className="big-num">{before}</span><span className="muted small">now</span></div>
              <span className="arrow" aria-hidden>→</span>
              <div><span className={`big-num ${after > before ? "up" : ""}`}>{after}</span><span className="muted small">with your edits</span></div>
            </div>
            <div className="meter" aria-hidden><div style={{ width: `${after}%` }} /><div className="meter-before" style={{ width: `${before}%` }} /></div>
            {after > before && <p className="win">+{after - before} points</p>}
          </div>
        </Section>
        <button
          className="btn btn-primary btn-block"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try { await downloadResumePdf(tailored, `${tailored.basics.name} - ${job.company}`); } finally { setBusy(false); }
          }}
        >
          {busy ? "Making PDF…" : "Download tailored résumé (PDF)"}
        </button>
        <p className="footnote">Your saved résumé doesn't change. Edits apply only to this job's copy.</p>
      </div>
    </div>
  );
}

function where(s: Suggestion, r: Resume): string {
  const t = s.target;
  if (t.kind === "summary") return "Summary";
  if (t.kind === "addSkill") return `Skills${r.skills[t.group] ? ` · ${r.skills[t.group]!.name}` : ""}`;
  const w = r.work[t.work];
  return `Experience${w ? ` · ${w.position || w.name}` : ""}`;
}

function People({ job, profile }: { job: Job; profile: SearchProfile }) {
  const search = (q: string) => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(q)}`;
  const searches = [
    profile.school && { label: `${profile.school} alumni`, q: `${job.company} ${profile.school}` },
    ...profile.pastEmployers.map((e) => ({ label: `People who also worked at ${e}`, q: `${job.company} ${e}` })),
    { label: "Recruiters", q: `${job.company} recruiter` },
    { label: `People on this team`, q: `${job.company} ${job.title}` },
  ].filter(Boolean) as { label: string; q: string }[];

  return (
    <div className="columns">
      <div>
        <Section title={`People at ${job.company}`}>
          {job.contacts.length === 0 && <p className="pad muted">No matches yet. Try the searches on the right.</p>}
          <ul className="list list-flat" role="list">
            {job.contacts.map((c) => (
              <li key={c.name} className="row person">
                <span className="avatar" aria-hidden>{initials(c.name)}</span>
                <div className="row-main">
                  <p className="row-title">{c.name}</p>
                  <p className="row-sub">{c.role}</p>
                  <p className="row-why">{c.matchOn.join(" · ")}{c.note && ` — ${c.note}`}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
        {job.sample && <SampleNote>These people are made up for the demo.</SampleNote>}
      </div>
      <div>
        <Section title="Find more on LinkedIn">
          <ul className="list list-flat" role="list">
            {searches.map((s) => (
              <li key={s.label}>
                <a className="row" href={search(s.q)} target="_blank" rel="noreferrer">
                  <div className="row-main"><p className="row-title">{s.label}</p></div>
                  <Icon name="chevron" />
                </a>
              </li>
            ))}
          </ul>
        </Section>
        <p className="footnote">Opens LinkedIn search in a new tab. The app doesn't collect LinkedIn data itself; that's against LinkedIn's rules.</p>
      </div>
    </div>
  );
}

const initials = (name: string) => name.replace(/\(.*\)/, "").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

function Prep({ job, onChange }: { job: Job; onChange: (j: Job) => void }) {
  const p = job.prep;
  const [newQ, setNewQ] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const list = (title: string, items: string[]) =>
    items.length > 0 && (
      <Section title={title}>
        <ul className="bullets">{items.map((i) => <li key={i}>{i}</li>)}</ul>
      </Section>
    );
  const setDraft = (i: number, draft: string) =>
    onChange({ ...job, appQuestions: job.appQuestions.map((q, j) => (j === i ? { ...q, draft } : q)) });
  const noPrep = !p.knownFor.length && !p.news.length && !p.questions.length && !p.studyTopics.length && !p.interviewProcess;

  return (
    <div className="columns">
      <div>
        {noPrep && <Section title="Interview prep"><p className="pad muted">Prep notes for this company will appear here.</p></Section>}
        {list("Likely interview questions", p.questions)}
        {list("What to review", p.studyTopics)}
        {p.interviewProcess && <Section title="Interview process"><p className="pad">{p.interviewProcess}</p></Section>}
        {list("What they're known for", p.knownFor)}
        {list("Recent news", p.news)}
        {job.sample && !noPrep && <SampleNote>Sample prep for a made-up company.</SampleNote>}
      </div>
      <div>
        <Section title="Application questions">
          {job.appQuestions.length === 0 && <p className="pad muted">Paste a question from the application below to get a draft answer.</p>}
          {job.appQuestions.map((q, i) => (
            <div key={i} className="pad app-q">
              <p className="row-title">{q.question}</p>
              <textarea rows={5} value={q.draft} onChange={(e) => setDraft(i, e.target.value)} />
              <button className="btn btn-plain btn-sm" onClick={() => { void navigator.clipboard.writeText(q.draft); setCopied(i); }}>
                {copied === i ? "✓ Copied" : "Copy answer"}
              </button>
            </div>
          ))}
          <form
            className="pad inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newQ.trim()) return;
              onChange({ ...job, appQuestions: [...job.appQuestions, { question: newQ.trim(), draft: "" }] });
              setNewQ("");
            }}
          >
            <input value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="Paste an application question…" />
            <button className="btn btn-secondary btn-sm" type="submit">Add</button>
          </form>
        </Section>
      </div>
    </div>
  );
}
