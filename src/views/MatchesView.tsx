import { useState } from "react";
import { FitRing, Icon, Segmented, fitLabel, salary } from "../components/ui";
import { BOARDS } from "../lib/jobSources";
import { titleFitsRoles } from "../lib/jobText";
import { fitScore, matchResume } from "../lib/match";
import { enableAlerts, type useJobSearch } from "../lib/useJobSearch";
import type { Job, JobStatus, Resume, SearchProfile } from "../types";

type Filter = "new" | "saved" | "applied" | "interview" | "all";
type Search = ReturnType<typeof useJobSearch>;

function ago(iso: string): string {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const d = Math.round(h / 24);
  return `${d} ${d === 1 ? "day" : "days"} ago`;
}

/** Home: today's matches, best first. */
export function MatchesView({ jobs: all, resume, profile, search }: { jobs: Job[]; resume: Resume; profile: SearchProfile; search: Search }) {
  // Found-but-untouched postings must fit the current roles (they may have changed).
  const roles = profile.roles;
  const jobs = all.filter((j) => j.source !== "search" || j.status !== "new" || titleFitsRoles(j.title, roles));
  const count = (s: JobStatus) => jobs.filter((j) => j.status === s).length;
  const [filter, setFilter] = useState<Filter>(count("new") ? "new" : "all");
  const [alerts, setAlerts] = useState(() => ("Notification" in window ? Notification.permission : "unsupported"));

  const rows = jobs
    .filter((j) => filter === "all" || j.status === filter)
    .map((job) => ({ job, fit: fitScore(job, profile, matchResume(resume, job), resume) }))
    .sort((a, b) => b.fit.score - a.fit.score);

  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const fresh = count("new");
  const { state, progress, error, run } = search;

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">{today}</p>
        <div className="title-row">
          <h1 className="large-title">Matches</h1>
          <a className="btn btn-plain" href="#/add"><Icon name="plus" />Add job</a>
        </div>
        <p className="subhead">
          {fresh ? `${fresh} open ${roles.join(" / ")} ${fresh === 1 ? "job" : "jobs"} to review` : "You're all caught up"}
        </p>
      </header>

      <section className="search-bar" aria-live="polite">
        <div className="search-status">
          {progress ? (
            <>
              <p className="search-line">
                {progress.stage === "boards" ? `Checking company job boards… ${progress.done} of ${progress.total}` : `Reading job descriptions… ${progress.done} of ${progress.total}`}
              </p>
              <progress max={progress.total || 1} value={progress.done} />
            </>
          ) : error ? (
            <p className="search-line warn-text">Search didn't finish: {error}</p>
          ) : state?.lastRunAt ? (
            <p className="search-line">
              Searched {BOARDS.length} company job boards {ago(state.lastRunAt)}: {state.lastFound} {roles.join(" / ")} roles in the US
              {state.lastAdded > 0 && <>, <strong>{state.lastAdded} new</strong></>}.
              {state.failedBoards.length > 0 && <span className="muted"> Couldn't reach {state.failedBoards.join(", ")}.</span>}
            </p>
          ) : (
            <p className="search-line">Not searched yet.</p>
          )}
          <p className="muted search-note">Nothing is saved: your résumé and matches are erased when you close this tab.</p>
        </div>
        <div className="search-actions">
          <button className="btn btn-primary btn-sm" onClick={() => void run()} disabled={!!progress}>{progress ? "Searching…" : "Search now"}</button>
          {alerts === "default" && (
            <button className="btn btn-plain btn-sm" onClick={async () => setAlerts(await enableAlerts())}>Turn on alerts</button>
          )}
        </div>
      </section>

      <Segmented
        label="Filter matches"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "new", label: "New", count: fresh },
          { value: "saved", label: "Saved", count: count("saved") },
          { value: "applied", label: "Applied", count: count("applied") },
          { value: "interview", label: "Interview", count: count("interview") },
          { value: "all", label: "All" },
        ]}
      />

      {rows.length === 0 ? (
        <div className="empty">
          <p className="empty-title">{progress ? "Searching…" : "Nothing here yet"}</p>
          <p className="muted">{filter === "new" ? "New matches will show up here." : "Jobs move here when you change their status."}</p>
        </div>
      ) : (
        <ul className="list" role="list">
          {rows.map(({ job, fit }) => (
            <li key={job.id}>
              <a className="row match-row" href={`#/job/${encodeURIComponent(job.id)}`}>
                <FitRing score={fit.score} />
                <div className="row-main">
                  <p className="row-title">{job.title}</p>
                  <p className="row-sub">
                    {job.company} · {job.location}
                    {job.closed && <> · <span className="warn-text">No longer posted</span></>}
                  </p>
                  <p className="row-why">
                    <span className={`fit-word fit-${fit.score >= 65 ? "good" : fit.score >= 50 ? "ok" : "low"}`}>{fitLabel(fit.score)}</span>
                    {" · "}{fit.summary}
                  </p>
                </div>
                <div className="row-meta">
                  <span>{salary(job.salaryMin, job.salaryMax)}</span>
                  {profile.needsSponsorship && job.sponsorship !== "yes" && (
                    <span className={job.sponsorship === "no" ? "warn-text" : "muted"}>{job.sponsorship === "no" ? "No sponsorship" : "Sponsorship unclear"}</span>
                  )}
                  {job.postedAt && <span className="muted">Posted {job.postedAt}</span>}
                </div>
                <Icon name="chevron" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
