import { useState } from "react";
import { Icon, Section, toList } from "../components/ui";
import type { Job, Sponsorship, Workplace } from "../types";
import { Field } from "./ResumeView";

/** Add a job by hand (the daily search will add most of them for you). */
export function AddJobView({ onAdd }: { onAdd: (job: Job) => void }) {
  const [f, setF] = useState({
    title: "", company: "", industry: "", location: "", url: "", salaryMin: "", salaryMax: "",
    years: "", sponsorship: "unknown" as Sponsorship, workplace: "onsite" as Workplace, required: "", nice: "", description: "",
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <a href="#/" className="back"><Icon name="back" />Matches</a>
      <header className="page-head">
        <h1 className="large-title">Add a job</h1>
        <p className="subhead">Found one yourself? Paste the details and it'll be scored against your résumé.</p>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAdd({
            id: `j-${Date.now()}`,
            title: f.title.trim(),
            company: f.company.trim(),
            industry: f.industry.trim() || "Other",
            location: f.location.trim(),
            workplace: f.workplace,
            salaryMin: Number(f.salaryMin.replace(/\D/g, "")) || undefined,
            salaryMax: Number(f.salaryMax.replace(/\D/g, "")) || undefined,
            sponsorship: f.sponsorship,
            sponsorshipNote: "",
            yearsRequired: Number(f.years) || 0,
            requiredSkills: toList(f.required),
            niceSkills: toList(f.nice),
            url: f.url.trim(),
            foundAt: new Date().toISOString().slice(0, 10),
            description: f.description.trim(),
            status: "saved",
            notes: "",
            suggestions: {},
            contacts: [],
            prep: { knownFor: [], news: [], questions: [], studyTopics: [], interviewProcess: "" },
            appQuestions: [],
          });
        }}
      >
        <div className="columns">
          <div>
            <Section title="The job">
              <div className="form">
                <Field label="Job title"><input required value={f.title} onChange={set("title")} /></Field>
                <Field label="Company"><input required value={f.company} onChange={set("company")} /></Field>
                <Field label="Link to the listing"><input type="url" value={f.url} onChange={set("url")} placeholder="https://" /></Field>
                <Field label="Description"><textarea rows={6} value={f.description} onChange={set("description")} /></Field>
              </div>
            </Section>
          </div>
          <div>
            <Section title="Details">
              <div className="form">
                <div className="form-2">
                  <Field label="Industry"><input value={f.industry} onChange={set("industry")} placeholder="Fintech" /></Field>
                  <Field label="Location"><input value={f.location} onChange={set("location")} /></Field>
                  <Field label="Salary from"><input inputMode="numeric" value={f.salaryMin} onChange={set("salaryMin")} placeholder="$" /></Field>
                  <Field label="Salary to"><input inputMode="numeric" value={f.salaryMax} onChange={set("salaryMax")} placeholder="$" /></Field>
                  <Field label="Years asked"><input inputMode="numeric" value={f.years} onChange={set("years")} placeholder="0" /></Field>
                  <Field label="Work style">
                    <select value={f.workplace} onChange={set("workplace")}>
                      <option value="onsite">In the office</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="remote">Remote</option>
                    </select>
                  </Field>
                </div>
                <Field label="Visa sponsorship">
                  <select value={f.sponsorship} onChange={set("sponsorship")}>
                    <option value="unknown">Not stated</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </Field>
                <Field label="Required skills (comma-separated)"><input value={f.required} onChange={set("required")} placeholder="Python, SQL, AWS" /></Field>
                <Field label="Nice-to-have skills"><input value={f.nice} onChange={set("nice")} /></Field>
              </div>
            </Section>
            <button className="btn btn-primary btn-block" type="submit">Add to Matches</button>
          </div>
        </div>
      </form>
    </>
  );
}
