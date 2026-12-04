import { describe, expect, it } from "vitest";
import { sampleProfile, sampleResumes, sampleJobs } from "../sampleData";
import type { Job, Resume, Suggestion } from "../types";
import { postingThemes } from "./keywords";
import { applySuggestions, bestResume, fitScore, hasSkill, matchResume } from "./match";

const resume = sampleResumes()[0] as Resume;
const job = { requiredSkills: ["Python", "SQL", "Kubernetes"], niceSkills: ["Go"] };

describe("skill matching", () => {
  it("does not count JavaScript as Java", () => {
    // A job asking for Java would otherwise look covered by a JS-only résumé.
    expect(hasSkill("built tools in javascript and typescript", "Java")).toBe(false);
    expect(hasSkill("services in java and kotlin", "Java")).toBe(true);
  });

  it("matches skills with symbols, like C++ and Node.js", () => {
    expect(hasSkill("wrote c++ and node.js services", "C++")).toBe(true);
    expect(hasSkill("wrote c++ and node.js services", "Node.js")).toBe(true);
    expect(hasSkill("wrote c and node services", "C++")).toBe(false);
  });
});

describe("tailoring a résumé to a job", () => {
  const addK8s: Suggestion = {
    id: "s1",
    target: { kind: "addSkill", group: 0 },
    original: "",
    proposed: "Kubernetes",
    reason: "Required by the job",
    state: "pending",
  };

  it("raises the match score when the user accepts a suggestion that adds a missing skill", () => {
    const before = matchResume(resume, job);
    const after = matchResume(applySuggestions(resume, [{ ...addK8s, state: "accepted" }]), job);
    expect(before.missing).toContain("Kubernetes");
    expect(after.score).toBeGreaterThan(before.score);
  });

  it("leaves the résumé unchanged for rejected or pending suggestions, and never edits the original", () => {
    const snapshot = JSON.stringify(resume);
    const out = applySuggestions(resume, [addK8s, { ...addK8s, id: "s2", state: "rejected" }]);
    expect(JSON.stringify(out)).toBe(snapshot);
    applySuggestions(resume, [{ ...addK8s, state: "accepted" }]);
    expect(JSON.stringify(resume)).toBe(snapshot); // base version untouched
  });

  it("uses the user's own edited wording instead of the proposed text", () => {
    const s: Suggestion = {
      id: "s3",
      target: { kind: "summary" },
      original: resume.basics.summary,
      proposed: "AI wording",
      edited: "My own wording",
      reason: "",
      state: "accepted",
    };
    expect(applySuggestions(resume, [s]).basics.summary).toBe("My own wording");
  });
});

describe("fit score", () => {
  // The score is how the experience on a résumé matches the listing,
  // not how much they'd like the job.
  const fit = (j: Job, p = sampleProfile(), r = resume) => fitScore(j, p, matchResume(r, j), r);

  it("does not change with preferences like industry, salary or remote", () => {
    const j = sampleJobs()[0] as Job;
    const liked = fit(j, { ...sampleProfile(), industries: [j.industry], workplaces: [j.workplace], minSalary: 0 });
    const disliked = fit(j, { ...sampleProfile(), industries: ["Gaming"], workplaces: ["remote"], minSalary: 900000 });
    expect(liked.score).toBe(disliked.score);
  });

  it("scores lower when the posting asks for more years than the user has", () => {
    const j = sampleJobs()[0] as Job;
    const enough = fit({ ...j, yearsRequired: 1 }, { ...sampleProfile(), yearsExperience: 2 });
    const short = fit({ ...j, yearsRequired: 6 }, { ...sampleProfile(), yearsExperience: 2 });
    expect(short.score).toBeLessThan(enough.score);
    expect(short.concerns.join(" ")).toContain("asks for 6+ years; you have 2");
  });

  it("scores higher when the user's past work covers what the posting is about", () => {
    const description = "What you'll do: own the roadmap for onboarding. Run experiments on onboarding, partner with engineering and design, talk to customers about onboarding and retention, and report on retention metrics.";
    const j: Job = { ...(sampleJobs()[0] as Job), description, themes: undefined, requiredSkills: [], niceSkills: [] };
    const related = structuredClone(resume);
    related.work[0]!.highlights.push("Redesigned onboarding with engineering and design after customer interviews; ran experiments that lifted retention metrics.");
    expect(fit(j, sampleProfile(), related).score).toBeGreaterThan(fit(j).score);
    expect(fit(j, sampleProfile(), related).reasons.join(" ")).toContain("growth & retention");
  });

  it("reads what a posting is about from the role, not the benefits or company blurb", () => {
    // Real postings open with a company pitch and end with benefits; only the middle is the job.
    const text = "About us: we are a global payments company. What you'll do: own the roadmap and run user research with customers. Benefits: health insurance and learning stipend.";
    const themes = postingThemes(text);
    expect(themes).toEqual(expect.arrayContaining(["roadmaps & prioritization", "user research"]));
    expect(themes).not.toContain("payments & finance");
    expect(themes).not.toContain("healthcare");
  });

  it("keeps visa sponsorship as a warning, outside the score", () => {
    const j = { ...(sampleJobs()[0] as Job), sponsorship: "no" as const };
    const p = { ...sampleProfile(), needsSponsorship: true };
    expect(fit(j, p).flags).toContain("Does not sponsor visas.");
    expect(fit(j, p).score).toBe(fit({ ...j, sponsorship: "yes" }, p).score);
  });

  it("recommends the résumé version that covers more of the job's skills", () => {
    const resumes = sampleResumes();
    for (const j of sampleJobs()) {
      const best = bestResume(resumes, j)!;
      for (const r of resumes) expect(best.match.score).toBeGreaterThanOrEqual(matchResume(r, j).score);
    }
  });
});
