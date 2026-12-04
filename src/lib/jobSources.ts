// Real job listings, read straight from companies' public job boards. All three
// platforms allow browser access (CORS: *), so no server is needed. LinkedIn and
// Indeed are deliberately absent: their terms forbid automated collection.
// Company list: boards checked on 2026-12-03 to respond and list product manager roles.
import type { Job } from "../types";
import { postingThemes } from "./keywords";
import { detectSkills } from "./roles";
import { htmlToText, isUSLocation, parseSalary, parseSponsorship, parseYears, titleFitsRoles, workplaceOf } from "./jobText";

export interface Board {
  kind: "greenhouse" | "lever" | "ashby";
  token: string;
  company: string;
  industry: string;
}

const gh = (token: string, company: string, industry: string): Board => ({ kind: "greenhouse", token, company, industry });
const lv = (token: string, company: string, industry: string): Board => ({ kind: "lever", token, company, industry });
const ab = (token: string, company: string, industry: string): Board => ({ kind: "ashby", token, company, industry });

export const BOARDS: Board[] = [
  gh("airbnb", "Airbnb", "Consumer apps"), gh("stripe", "Stripe", "Fintech"), gh("figma", "Figma", "SaaS / Enterprise"),
  gh("dropbox", "Dropbox", "SaaS / Enterprise"), gh("robinhood", "Robinhood", "Fintech"), gh("coinbase", "Coinbase", "Fintech"),
  gh("reddit", "Reddit", "Media & Entertainment"), gh("pinterest", "Pinterest", "Consumer apps"), gh("lyft", "Lyft", "Consumer apps"),
  gh("instacart", "Instacart", "E-commerce"), gh("asana", "Asana", "SaaS / Enterprise"), gh("gitlab", "GitLab", "Developer tools"),
  gh("databricks", "Databricks", "AI / ML"), gh("cloudflare", "Cloudflare", "Developer tools"), gh("datadog", "Datadog", "Developer tools"),
  gh("mongodb", "MongoDB", "Developer tools"), gh("twilio", "Twilio", "Developer tools"), gh("squarespace", "Squarespace", "E-commerce"),
  gh("duolingo", "Duolingo", "Edtech"), gh("affirm", "Affirm", "Fintech"), gh("chime", "Chime", "Fintech"), gh("brex", "Brex", "Fintech"),
  gh("anthropic", "Anthropic", "AI / ML"), gh("scaleai", "Scale AI", "AI / ML"), gh("flexport", "Flexport", "E-commerce"),
  gh("zocdoc", "Zocdoc", "Healthtech"), gh("oscar", "Oscar Health", "Healthtech"), gh("betterment", "Betterment", "Fintech"),
  gh("calendly", "Calendly", "SaaS / Enterprise"), gh("doordashusa", "DoorDash", "E-commerce"), gh("gusto", "Gusto", "SaaS / Enterprise"),
  gh("elastic", "Elastic", "Developer tools"), gh("okta", "Okta", "SaaS / Enterprise"), gh("samsara", "Samsara", "SaaS / Enterprise"),
  gh("toast", "Toast", "SaaS / Enterprise"), gh("faire", "Faire", "E-commerce"), gh("mercury", "Mercury", "Fintech"),
  lv("spotify", "Spotify", "Media & Entertainment"), lv("outreach", "Outreach", "SaaS / Enterprise"),
  ab("ramp", "Ramp", "Fintech"), ab("notion", "Notion", "SaaS / Enterprise"), ab("linear", "Linear", "Developer tools"),
  ab("openai", "OpenAI", "AI / ML"), ab("perplexity", "Perplexity", "AI / ML"), ab("posthog", "PostHog", "Developer tools"),
  ab("benchling", "Benchling", "Biotech"), ab("harvey", "Harvey", "AI / ML"), ab("sierra", "Sierra", "AI / ML"), ab("cohere", "Cohere", "AI / ML"),
];

/** A posting as read from a board, before scoring. */
export interface Posting {
  id: string; // "<kind>:<token>:<board id>"
  board: Board;
  title: string;
  location: string;
  country?: string;
  isRemote?: boolean;
  url: string;
  postedAt: string;
  text: string; // plain-text description (empty until fetched, for Greenhouse)
  compensation?: string;
  detailUrl?: string; // Greenhouse needs a second request for the description
}

type Fetch = typeof fetch;
const get = async (fetchFn: Fetch, url: string) => {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${r.status} from ${new URL(url).host}`);
  return r.json();
};

/** One company's open postings (descriptions included except for Greenhouse). */
export async function listPostings(b: Board, fetchFn: Fetch = fetch): Promise<Posting[]> {
  const id = (x: string | number) => `${b.kind}:${b.token}:${x}`;
  if (b.kind === "greenhouse") {
    const j = (await get(fetchFn, `https://boards-api.greenhouse.io/v1/boards/${b.token}/jobs`)) as { jobs: { id: number; title: string; location?: { name?: string }; absolute_url: string; first_published?: string; updated_at: string }[] };
    return j.jobs.map((x) => ({
      id: id(x.id), board: b, title: x.title.trim(), location: x.location?.name ?? "", url: x.absolute_url,
      postedAt: (x.first_published ?? x.updated_at).slice(0, 10), text: "",
      detailUrl: `https://boards-api.greenhouse.io/v1/boards/${b.token}/jobs/${x.id}`,
    }));
  }
  if (b.kind === "lever") {
    const j = (await get(fetchFn, `https://api.lever.co/v0/postings/${b.token}?mode=json`)) as { id: string; text: string; categories?: { location?: string; allLocations?: string[] }; country?: string; workplaceType?: string; hostedUrl: string; createdAt: number; descriptionPlain?: string; lists?: { text: string; content: string }[]; additionalPlain?: string; salaryRange?: { min: number; max: number } }[];
    return j.map((x) => ({
      id: id(x.id), board: b, title: x.text.trim(),
      location: [x.categories?.allLocations?.join("; ") || x.categories?.location, x.workplaceType].filter(Boolean).join(" · "),
      country: x.country, url: x.hostedUrl, postedAt: new Date(x.createdAt).toISOString().slice(0, 10),
      text: [x.descriptionPlain, ...(x.lists ?? []).map((l) => `${l.text}\n${htmlToText(l.content)}`), x.additionalPlain].filter(Boolean).join("\n\n"),
      compensation: x.salaryRange ? `$${x.salaryRange.min} - $${x.salaryRange.max}` : undefined,
    }));
  }
  const j = (await get(fetchFn, `https://api.ashbyhq.com/posting-api/job-board/${b.token}?includeCompensation=true`)) as { jobs: { id: string; title: string; location: string; secondaryLocations?: { location: string }[]; isRemote?: boolean; workplaceType?: string; address?: { postalAddress?: { addressCountry?: string } }; jobUrl: string; publishedAt: string; descriptionPlain?: string; compensation?: { scrapeableCompensationSalarySummary?: string; compensationTierSummary?: string } }[] };
  return j.jobs.map((x) => ({
    id: id(x.id), board: b, title: x.title.trim(),
    location: [x.location, ...(x.secondaryLocations ?? []).map((s) => s.location), x.workplaceType].filter(Boolean).join(" · "),
    country: x.address?.postalAddress?.addressCountry && !x.secondaryLocations?.length ? x.address.postalAddress.addressCountry : undefined,
    isRemote: x.isRemote, url: x.jobUrl, postedAt: x.publishedAt.slice(0, 10), text: x.descriptionPlain ?? "",
    compensation: x.compensation?.scrapeableCompensationSalarySummary ?? x.compensation?.compensationTierSummary,
  }));
}

/** Fills in a Greenhouse posting's description (one extra request per job). */
export async function withDetails(p: Posting, fetchFn: Fetch = fetch): Promise<Posting> {
  if (!p.detailUrl || p.text) return p;
  const d = (await get(fetchFn, p.detailUrl)) as { content?: string };
  return { ...p, text: htmlToText(d.content ?? "") };
}

/** Postings worth showing: a wanted role, open to someone in the US. */
export function isCandidate(p: Posting, roles: string[]): boolean {
  return titleFitsRoles(p.title, roles) && isUSLocation(p.location, p.country);
}

const MAX_DESCRIPTION = 2500; // ~450 jobs × 2.5 KB stays well under the browser's ~5 MB limit

export function toJob(p: Posting, today: string): Job {
  const salary = parseSalary(p.compensation ?? "") ?? parseSalary(p.text);
  const sponsorship = parseSponsorship(p.text);
  return {
    id: p.id,
    source: "search",
    title: p.title,
    company: p.board.company,
    industry: p.board.industry,
    location: p.location.replace(/ · (Remote|Hybrid|OnSite|onsite|hybrid|remote)$/i, ""),
    workplace: workplaceOf(p.location, p.isRemote),
    salaryMin: salary?.min,
    salaryMax: salary?.max,
    sponsorship,
    sponsorshipNote: { yes: "The posting says it sponsors visas.", no: "The posting says it does not sponsor visas.", unknown: "The posting doesn't mention sponsorship. Ask the recruiter early." }[sponsorship],
    yearsRequired: parseYears(p.text, p.title),
    requiredSkills: detectSkills(p.text),
    themes: postingThemes(p.text), // from the full text, before it is shortened
    niceSkills: [],
    url: p.url,
    foundAt: today,
    postedAt: p.postedAt,
    description: p.text.length > MAX_DESCRIPTION ? `${p.text.slice(0, MAX_DESCRIPTION).trimEnd()}…` : p.text,
    status: "new",
    notes: "",
    suggestions: {},
    contacts: [],
    prep: { knownFor: [], news: [], questions: [], studyTopics: [], interviewProcess: "" },
    appQuestions: [],
  };
}

/**
 * Merges a fresh search into the saved list:
 * - new postings are added as "new";
 * - postings already saved keep their status, notes and edits (facts are refreshed);
 * - "new" postings that disappeared are dropped; ones the user acted on are kept, marked closed;
 * - the built-in sample jobs are removed; jobs added by hand stay.
 */
export function mergeSearch(saved: Job[], found: Job[]): { jobs: Job[]; added: Job[] } {
  const foundIds = new Set(found.map((j) => j.id));
  const savedById = new Map(saved.map((j) => [j.id, j]));
  const added: Job[] = [];
  const merged = found.map((f) => {
    const old = savedById.get(f.id);
    if (!old) {
      added.push(f);
      return f;
    }
    return { ...f, status: old.status, notes: old.notes, suggestions: old.suggestions, appQuestions: old.appQuestions, contacts: old.contacts, prep: old.prep, foundAt: old.foundAt, closed: false };
  });
  const kept = saved
    .filter((j) => !foundIds.has(j.id))
    .filter((j) => !j.sample && j.source !== "sample")
    .filter((j) => j.source !== "search" || j.status !== "new")
    .map((j) => (j.source === "search" ? { ...j, closed: true } : j));
  return { jobs: [...merged, ...kept], added };
}

/** Runs `fn` over items with at most `limit` in flight. */
export async function pool<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>, onDone?: () => void): Promise<PromiseSettledResult<R>[]> {
  const out: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try { out[i] = { status: "fulfilled", value: await fn(items[i]!) }; }
      catch (reason) { out[i] = { status: "rejected", reason }; }
      onDone?.();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
