// Turns résumé text (from a PDF, Word file or paste) into a JSON Resume object.
// Rule-based, so it runs offline and instantly; the user reviews the result and
// can fix anything on the Résumés page. An AI parser can replace this later.
import type { Resume } from "../types";
import { detectSkills } from "./roles";

const HEADINGS: [RegExp, Section][] = [
  [/^(professional |work |relevant )?(experience|employment|work history)\b/i, "work"],
  [/^education\b/i, "education"],
  [/^(technical |core )?skills\b|^technologies\b|^skills (&|and) /i, "skills"],
  [/^(academic |personal |selected )?projects\b/i, "projects"],
  [/^(summary|profile|objective|about( me)?)\b/i, "summary"],
  [/^(leadership|activities|certifications?|awards|honors|publications|interests|volunteer)/i, "other"],
];
type Section = "header" | "work" | "education" | "skills" | "projects" | "summary" | "other";

const MONTH = "jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec";
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DATE = `(?:(?:${MONTH})[a-z]*\\.?\\s+\\d{4}|\\d{1,2}/\\d{4}|\\d{4})`;
const RANGE = new RegExp(`(${DATE})\\s*(?:-|–|—|to)\\s*(${DATE}|present|current|now)`, "i");
const BULLET = /^[•\-*▪◦●○■·]\s*/;

/** Résumé bullets usually start with an action verb ("Built…", "Led…", "Cleaned…"). */
const ACTION = /^(built|led|created|designed|developed|implemented|launched|managed|improved|reduced|increased|wrote|ran|analy[sz]ed|automated|taught|mentored|researched|presented|organized|coordinated|deployed|migrated|optimized|trained|owned|shipped|drove|delivered|supported|collaborated|partnered|conducted|established|streamlined|[a-z]+ed)\b/i;

function heading(line: string): Section | null {
  if (line.length > 40) return null;
  // Centered headings in a PDF can arrive with an indentation bullet; ignore it.
  const clean = line.replace(BULLET, "").replace(/[:\s]+$/, "");
  for (const [re, s] of HEADINGS) if (re.test(clean)) return s;
  return null;
}

/** "Jun 2023" | "06/2023" | "2023" → "2023-06" (year alone → mid-year). */
export function toYearMonth(token: string): string {
  const t = token.toLowerCase().trim();
  const slash = t.match(/^(\d{1,2})\/(\d{4})$/);
  if (slash) return `${slash[2]}-${slash[1]!.padStart(2, "0")}`;
  const named = t.match(new RegExp(`^(${MONTH})[a-z]*\\.?\\s+(\\d{4})$`));
  if (named) return `${named[2]}-${String(MONTHS.indexOf(named[1]!.slice(0, 3)) + 1).padStart(2, "0")}`;
  const year = t.match(/^(\d{4})$/);
  return year ? `${year[1]}-06` : "";
}

const TITLE_WORDS = /\b(engineer|developer|analyst|intern|scientist|manager|assistant|associate|consultant|designer|researcher|lead|director|specialist|coordinator|fellow|teaching|ta|founder|president)\b/i;

export function parseResume(text: string, label = "My résumé"): Resume {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => l && !/^[•\-*▪◦●○■·]$/.test(l));
  const sections: Record<Section, string[]> = { header: [], work: [], education: [], skills: [], projects: [], summary: [], other: [] };
  let current: Section = "header";
  for (const line of lines) {
    const h = heading(line);
    if (h) current = h;
    else sections[current].push(line);
  }

  const all = lines.join("\n");
  const email = all.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ?? "";
  const phone = all.match(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/)?.[0] ?? "";
  const url = all.match(/(https?:\/\/)?(www\.)?(linkedin\.com\/in\/[\w-]+|github\.com\/[\w-]+)/i)?.[0] ?? "";
  const top = (sections.header.length ? sections.header : lines.slice(0, 5)).map((l) => l.replace(BULLET, ""));
  const name =
    top.find((l) => !/[@\d|/]/.test(l) && l.split(" ").length >= 2 && l.split(" ").length <= 4 && l.length < 40) ?? "";
  const location = top.join(" | ").match(/\b[A-Z][a-zA-Z .]+,\s*[A-Z]{2}\b/)?.[0]?.trim() ?? "";

  // Skills: "Languages: Python, SQL" lines become groups; plain lines go to "Skills".
  const skills: Resume["skills"] = [];
  for (const line of sections.skills) {
    const m = line.replace(BULLET, "").match(/^([^:]{2,30}):\s*(.+)$/);
    const groupName = m ? m[1]!.trim() : "Skills";
    const keywords = (m ? m[2]! : line.replace(BULLET, "")).split(/[,;|•·]/).map((k) => k.trim()).filter((k) => k && k.length < 40);
    const g = skills.find((x) => x.name === groupName);
    if (g) g.keywords.push(...keywords.filter((k) => !g.keywords.includes(k)));
    else if (keywords.length) skills.push({ name: groupName, keywords });
  }
  // Known skills mentioned elsewhere (in bullets, projects) that the Skills section left out.
  const listed = new Set(skills.flatMap((g) => g.keywords.map((k) => k.toLowerCase())));
  const extra = detectSkills(all).filter((s) => !listed.has(s.toLowerCase()));
  if (extra.length) skills.push({ name: skills.length ? "Also mentioned" : "Skills", keywords: extra });

  return {
    id: `r-${Date.now()}`,
    label,
    basics: { name, email, phone, location, url, summary: sections.summary.join(" ") },
    work: parseEntries(sections.work).map((e) => {
      const [first = "", second = ""] = e.headers;
      let position = first;
      let company = second;
      if (!second) {
        const parts = first.split(/\s+[|–—-]\s+|,\s+|\s+at\s+/);
        position = parts[0] ?? "";
        company = parts[1] ?? "";
      }
      if (TITLE_WORDS.test(company) && !TITLE_WORDS.test(position)) [position, company] = [company, position];
      return { name: company, position, startDate: e.start, endDate: e.end, highlights: e.bullets };
    }),
    education: parseEducation(sections.education),
    skills,
    projects: parseEntries(sections.projects).map((e) => {
      const [title = "", ...rest] = e.headers;
      const [pname = "", ...desc] = title.split(/\s+[|–—-]\s+|:\s+/);
      return { name: pname, description: [...desc, ...rest].join(" — "), highlights: e.bullets };
    }),
  };
}

interface Entry { headers: string[]; bullets: string[]; start: string; end: string }

/** Groups lines into entries: header lines (title, company, dates) followed by bullets. */
function parseEntries(lines: string[]): Entry[] {
  const out: Entry[] = [];
  let cur: Entry | null = null;
  for (const raw of lines) {
    const isBullet = BULLET.test(raw) || (cur !== null && !RANGE.test(raw) && (raw.length > 70 || ACTION.test(raw)));
    if (isBullet && cur) {
      cur.bullets.push(raw.replace(BULLET, ""));
      continue;
    }
    if (!cur || cur.bullets.length > 0) {
      cur = { headers: [], bullets: [], start: "", end: "" };
      out.push(cur);
    }
    const range = raw.match(RANGE);
    let header = raw;
    if (range) {
      cur.start = toYearMonth(range[1]!);
      cur.end = /present|current|now/i.test(range[2]!) ? "" : toYearMonth(range[2]!);
      header = raw.replace(range[0], "").replace(/[\s|,–—-]+$/, "").replace(/^[\s|,–—-]+/, "");
    }
    if (header) cur.headers.push(header);
  }
  return out.filter((e) => e.headers.length || e.bullets.length);
}

function parseEducation(lines: string[]): Resume["education"] {
  const out: Resume["education"] = [];
  for (const line of lines) {
    const clean = line.replace(BULLET, "");
    const isSchool = /\b(university|college|institute|school|academy)\b/i.test(clean);
    if (isSchool || !out.length) out.push({ institution: "", area: "", studyType: "", endDate: "" });
    const e = out[out.length - 1]!;
    const years = clean.match(/\b(19|20)\d{2}\b/g);
    if (years) e.endDate = years[years.length - 1]!;
    const text = clean.replace(RANGE, "").replace(/\b(19|20)\d{2}\b/g, "").replace(/[\s|,–—-]+$/, "").trim();
    if (isSchool && !e.institution) e.institution = text.split(/\s+[|–—-]\s+|,\s+(?=[A-Z][a-z]+,?\s*[A-Z]{2}\b)/)[0] ?? text;
    else if (!e.studyType && /\b(B\.?S|B\.?A|M\.?S|MSE|M\.?Eng|MBA|Ph\.?D|Bachelor|Master|Associate|Doctor)/i.test(text)) {
      const [deg, area] = text.split(/\s+in\s+|,\s+/);
      e.studyType = deg?.trim() ?? "";
      e.area = area?.trim() ?? "";
    }
  }
  return out.filter((e) => e.institution || e.studyType);
}

/** Total years of work, counting overlapping jobs once. Rounded to the nearest half year. */
export function yearsOfExperience(r: Resume, today = new Date()): number {
  const toMonths = (ym: string) => {
    const [y, m] = ym.split("-").map(Number);
    return (y ?? 0) * 12 + ((m ?? 1) - 1);
  };
  const now = today.getFullYear() * 12 + today.getMonth();
  const spans = r.work
    .filter((w) => w.startDate)
    .map((w) => [toMonths(w.startDate), w.endDate ? toMonths(w.endDate) : now] as [number, number])
    .filter(([a, b]) => b >= a)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let end = -Infinity;
  for (const [a, b] of spans) {
    const start = Math.max(a, end);
    if (b > start) total += b - start;
    end = Math.max(end, b);
  }
  return Math.round((total / 12) * 2) / 2;
}
