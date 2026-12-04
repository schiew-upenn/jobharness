import { describe, expect, it } from "vitest";
import { migrateProfile } from "../App";
import { sampleJobs, sampleProfile } from "../sampleData";
import type { Job } from "../types";
import { isCandidate, listPostings, mergeSearch, toJob, type Board } from "./jobSources";

const board: Board = { kind: "ashby", token: "acme", company: "Acme", industry: "Fintech" };

function found(id: string, title = "Product Manager, Payments"): Job {
  return toJob({ id, board, title, location: "New York, NY", url: `https://jobs.example/${id}`, postedAt: "2026-12-01", text: "3+ years of product management experience. SQL and A/B testing." }, "2026-12-03");
}

describe("merging a day's search into saved jobs", () => {
  it("keeps status and notes on a job already saved", () => {
    const saved = [{ ...found("a"), status: "applied" as const, notes: "Referred by Sam", foundAt: "2026-11-20" }];
    const { jobs, added } = mergeSearch(saved, [found("a"), found("b")]);
    expect(added.map((j) => j.id)).toEqual(["b"]);
    const a = jobs.find((j) => j.id === "a")!;
    expect(a.status).toBe("applied");
    expect(a.notes).toBe("Referred by Sam");
    expect(a.foundAt).toBe("2026-11-20");
  });

  it("drops untouched jobs that were taken down, but keeps ones the user acted on as closed", () => {
    const saved = [found("gone-new"), { ...found("gone-applied"), status: "applied" as const }];
    const { jobs } = mergeSearch(saved, [found("c")]);
    expect(jobs.map((j) => j.id).sort()).toEqual(["c", "gone-applied"]);
    expect(jobs.find((j) => j.id === "gone-applied")!.closed).toBe(true);
  });

  it("replaces the built-in sample jobs but keeps jobs added by hand", () => {
    const manual: Job = { ...found("m"), source: "manual" };
    const { jobs } = mergeSearch([...sampleJobs(), manual], [found("c")]);
    expect(jobs.some((j) => j.sample)).toBe(false);
    expect(jobs.map((j) => j.id).sort()).toEqual(["c", "m"]);
  });
});

describe("reading a company board", () => {
  it("turns an Ashby posting into a job with salary, years and skills", async () => {
    const body = { jobs: [{ id: "x1", title: "Senior Product Manager", location: "San Francisco", isRemote: false, workplaceType: "Hybrid", jobUrl: "https://jobs.ashbyhq.com/acme/x1", publishedAt: "2026-11-30T10:00:00Z", descriptionPlain: "5+ years of experience in product management. Run A/B testing with Amplitude. We are unable to sponsor visas.", compensation: { scrapeableCompensationSalarySummary: "$180K - $220K" } }] };
    const fakeFetch = (async () => new Response(JSON.stringify(body))) as typeof fetch;
    const [p] = await listPostings(board, fakeFetch);
    expect(isCandidate(p!, ["Product Manager"])).toBe(true);
    const job = toJob(p!, "2026-12-03");
    expect(job).toMatchObject({ company: "Acme", salaryMin: 180000, salaryMax: 220000, yearsRequired: 5, sponsorship: "no", workplace: "hybrid" });
    expect(job.requiredSkills).toEqual(expect.arrayContaining(["A/B testing", "Amplitude", "product management"]));
  });
});

describe("Regression tests", () => {
  it("does not call a posting with no listed skills a perfect résumé match (2026-12-03)", async () => {
    // Bug: Stripe's PM New Grad posting names no tools, so the résumé match was 100%
    // and the job ranked first with "covers 0 of the listed skills" as a reason.
    const { matchResume, fitScore } = await import("./match");
    const { sampleResumes } = await import("../sampleData");
    const job = toJob({ id: "s", board, title: "Product Manager: New Grad Accelerator", location: "New York City", url: "", postedAt: "2026-03-20", text: "Own the entire lifecycle. Embed yourself with users." }, "2026-12-03");
    const m = matchResume(sampleResumes()[0]!, job);
    expect(m.score).toBe(50);
    expect(fitScore(job, sampleProfile(), m, sampleResumes()[0]!).reasons.join(" ")).not.toMatch(/covers 0/);
  });

  it("keeps a visitor's own roles when restoring an older backup (2026-12-03)", () => {
    // The app used to force every old profile to ["Product Manager"] (a single-user
    // choice). Now that anyone can use it, a restored backup must keep its roles.
    const old = { ...sampleProfile(), roles: ["Data Analyst"], version: undefined };
    expect(migrateProfile(old).roles).toEqual(["Data Analyst"]);
    // Fields added since the backup was made are filled in with defaults.
    const { concernsNote: _dropped, ...partial } = old;
    expect(migrateProfile(partial as typeof old).concernsNote).toBe("");
  });
});
