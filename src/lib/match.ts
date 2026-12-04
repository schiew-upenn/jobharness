// Résumé ↔ job matching and fit scoring. Runs locally and deterministically, so
// scores work today without an AI backend; AI-written reasons can be layered on later.
import type { Job, Resume, SearchProfile, Suggestion } from "../types";
import { postingThemes, themeOverlap } from "./keywords";

/** All résumé text, lowercased, for skill lookup. */
export function resumeText(r: Resume): string {
  const parts: string[] = [r.basics.summary];
  for (const w of r.work) parts.push(w.position, ...w.highlights);
  for (const s of r.skills) parts.push(s.name, ...s.keywords);
  for (const p of r.projects) parts.push(p.name, p.description, ...p.highlights);
  return parts.join(" \n ").toLowerCase();
}

/** Whole-term match: "Java" must not match "JavaScript"; "C++" and "Node.js" work. */
export function hasSkill(text: string, skill: string): boolean {
  const esc = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9+#])${esc}($|[^a-z0-9+#])`).test(text);
}

export interface MatchResult {
  score: number; // 0–100
  matched: string[];
  missing: string[];
}

/** How well a résumé covers a job's skills: required skills weigh 75%, nice-to-haves 25%. */
export function matchResume(r: Resume, job: Pick<Job, "requiredSkills" | "niceSkills">): MatchResult {
  const text = resumeText(r);
  const reqHit = job.requiredSkills.filter((s) => hasSkill(text, s));
  const niceHit = job.niceSkills.filter((s) => hasSkill(text, s));
  // A posting that names no skills tells us nothing: neutral, not a perfect match.
  if (!job.requiredSkills.length && !job.niceSkills.length) return { score: 50, matched: [], missing: [] };
  const reqPart = job.requiredSkills.length ? reqHit.length / job.requiredSkills.length : 1;
  const nicePart = job.niceSkills.length ? niceHit.length / job.niceSkills.length : 1;
  return {
    score: Math.round((reqPart * 0.75 + nicePart * 0.25) * 100),
    matched: [...reqHit, ...niceHit],
    missing: [
      ...job.requiredSkills.filter((s) => !reqHit.includes(s)),
      ...job.niceSkills.filter((s) => !niceHit.includes(s)),
    ],
  };
}

/** The résumé version that best matches a job. */
export function bestResume(resumes: Resume[], job: Job): { resume: Resume; match: MatchResult } | null {
  let best: { resume: Resume; match: MatchResult } | null = null;
  for (const resume of resumes) {
    const match = matchResume(resume, job);
    if (!best || match.score > best.match.score) best = { resume, match };
  }
  return best;
}

/** A copy of the résumé with every accepted suggestion applied. Never mutates `r`. */
export function applySuggestions(r: Resume, suggestions: Suggestion[]): Resume {
  const out: Resume = structuredClone(r);
  for (const s of suggestions) {
    if (s.state !== "accepted") continue;
    const text = (s.edited ?? s.proposed).trim();
    const t = s.target;
    if (t.kind === "summary") out.basics.summary = text;
    else if (t.kind === "highlight") {
      const w = out.work[t.work];
      if (w && t.item < w.highlights.length) w.highlights[t.item] = text;
    } else if (t.kind === "addHighlight") out.work[t.work]?.highlights.push(text);
    else if (t.kind === "addSkill") {
      let g = out.skills[t.group];
      if (!g) out.skills.push((g = { name: "Skills", keywords: [] }));
      for (const k of text.split(",").map((x) => x.trim()).filter(Boolean)) if (!g.keywords.includes(k)) g.keywords.push(k);
    }
  }
  return out;
}

/** Default suggestions for any résumé: one per job skill the résumé lacks.
 *  Honest by design — each says to add it only if true. AI rewrites come later. */
export function suggestionsFor(r: Resume, job: Job): Suggestion[] {
  const { missing } = matchResume(r, job);
  return missing.map((skill) => ({
    id: `auto-${skill}`,
    target: { kind: "addSkill", group: 0 },
    original: "",
    proposed: skill,
    reason: `${job.requiredSkills.includes(skill) ? "Required" : "Nice to have"} for this job. Add it only if you have really used it — a class or side project counts.`,
    state: "pending",
  }));
}

export interface FitPart {
  key: "skills" | "years" | "experience";
  label: string;
  score: number; // 0–100
  detail: string;
}

export interface Fit {
  /** 0–100: how well the résumé qualifies the user for the posting. Not how much they'd like it. */
  score: number;
  parts: FitPart[];
  /** Short line for the Matches list, e.g. "5 of 7 skills · 2 of 3 yrs · 60% overlap". */
  summary: string;
  reasons: string[]; // where the user is qualified
  concerns: string[]; // gaps in the user's qualifications
  /** Not about qualification, but can rule a job out (e.g. no visa sponsorship). */
  flags: string[];
}

const WEIGHTS = { skills: 0.4, years: 0.3, experience: 0.3 };

/** Years the user has vs years asked: full marks when they have them, then less per missing year. */
function yearsPart(have: number, asked: number): number {
  const gap = asked - have;
  if (gap <= 0) return 1;
  return [1, 0.7, 0.45, 0.25][gap] ?? 0.1;
}

/**
 * How well the user's experience matches the listing, from the résumé alone:
 * - skills (40%): the tools and methods the posting names, found on the résumé;
 * - years (30%): the experience it asks for vs hers;
 * - experience (30%): how much of what the posting is about (its most repeated words)
 *   also shows up in the résumé.
 * Industry, salary and workplace are preferences, so they don't change the score.
 */
export function fitScore(job: Job, profile: SearchProfile, match: MatchResult, resume: Resume): Fit {
  const reasons: string[] = [];
  const concerns: string[] = [];
  const flags: string[] = [];
  const listed = job.requiredSkills.length + job.niceSkills.length;

  // Skills
  if (!listed) reasons.push("The posting doesn't name specific tools, so skills count as neutral.");
  else if (match.matched.length) reasons.push(`Your résumé shows ${match.matched.length} of the ${listed} skills it names: ${match.matched.join(", ")}.`);
  if (match.missing.length) concerns.push(`Not on your résumé: ${match.missing.join(", ")}.`);

  // Years
  const have = profile.yearsExperience;
  const years = yearsPart(have, job.yearsRequired);
  if (years === 1) reasons.push(`It asks for ${job.yearsRequired}+ years; you have ${have}.`);
  else concerns.push(`It asks for ${job.yearsRequired}+ years; you have ${have}${job.yearsRequired - have === 1 ? " (a one-year gap is often flexible)" : ""}.`);

  // Experience: what the posting talks about vs what the résumé talks about
  const themes = job.themes ?? postingThemes(job.description);
  const { hit, miss } = themeOverlap(themes, resumeText(resume));
  const ratio = themes.length ? hit.length / themes.length : 0.5;
  const experience = Math.min(1, ratio / 0.7); // showing 70% of what a posting is about counts as a full match
  if (hit.length) reasons.push(`Your experience shows ${hit.length} of the ${themes.length} things it's about: ${hit.join(", ")}.`);
  if (miss.length) concerns.push(`Your résumé doesn't show: ${miss.join(", ")}.`);

  // Eligibility, kept out of the score
  if (profile.needsSponsorship && job.sponsorship === "no") flags.push("Does not sponsor visas.");
  if (profile.needsSponsorship && job.sponsorship === "unknown") flags.push("Visa sponsorship is not stated. Ask the recruiter early.");

  const parts: FitPart[] = [
    { key: "skills", label: "Skills", score: match.score, detail: listed ? `${match.matched.length} of ${listed}` : "none listed" },
    { key: "years", label: "Years", score: Math.round(years * 100), detail: `${have} of ${job.yearsRequired}+` },
    { key: "experience", label: "Experience", score: Math.round(experience * 100), detail: themes.length ? `${hit.length} of ${themes.length} topics` : "posting too short to tell" },
  ];
  const score = Math.round(100 * (WEIGHTS.skills * (match.score / 100) + WEIGHTS.years * years + WEIGHTS.experience * experience));
  const summary = [listed ? `${match.matched.length} of ${listed} skills` : null, `${have} of ${job.yearsRequired}+ yrs`, themes.length ? `${hit.length} of ${themes.length} topics` : null].filter(Boolean).join(" · ");
  return { score, parts, summary, reasons, concerns, flags };
}
