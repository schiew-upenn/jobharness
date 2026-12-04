// The app's data model. Résumés follow the JSON Resume standard (jsonresume.org),
// a subset of it.

export interface Resume {
  id: string;
  label: string; // the "version" name, e.g. "General SWE"
  basics: {
    name: string;
    email: string;
    phone: string;
    location: string;
    url: string;
    summary: string;
  };
  work: { name: string; position: string; startDate: string; endDate: string; highlights: string[] }[];
  education: { institution: string; area: string; studyType: string; endDate: string }[];
  skills: { name: string; keywords: string[] }[];
  projects: { name: string; description: string; highlights: string[] }[];
}

export type JobStatus = "new" | "saved" | "applied" | "interview" | "offer" | "rejected";
export const JOB_STATUSES: JobStatus[] = ["new", "saved", "applied", "interview", "offer", "rejected"];

export type Sponsorship = "yes" | "no" | "unknown";

/** Where in a résumé a suggested edit lands. */
export type SuggestionTarget =
  | { kind: "summary" }
  | { kind: "highlight"; work: number; item: number }
  | { kind: "addHighlight"; work: number }
  | { kind: "addSkill"; group: number };

export interface Suggestion {
  id: string;
  target: SuggestionTarget;
  original: string; // empty when the suggestion adds something new
  proposed: string;
  reason: string;
  state: "pending" | "accepted" | "rejected";
  edited?: string; // the user's own wording, used instead of `proposed` when accepted
}

export interface Contact {
  name: string;
  role: string;
  matchOn: string[]; // e.g. ["Same school", "ex-Example Corp"]
  note: string;
}

export interface Job {
  id: string;
  sample?: boolean; // true for demo listings shipped with the app
  source?: "search" | "manual" | "sample"; // where it came from (older saves: undefined)
  postedAt?: string; // when the company posted it
  closed?: boolean; // no longer on the company's job board
  themes?: string[]; // what the posting is about, from its full text (see lib/keywords)
  title: string;
  company: string;
  industry: string;
  location: string;
  workplace: "remote" | "hybrid" | "onsite";
  salaryMin?: number;
  salaryMax?: number;
  sponsorship: Sponsorship;
  sponsorshipNote: string;
  yearsRequired: number;
  requiredSkills: string[];
  niceSkills: string[];
  url: string;
  foundAt: string; // ISO date the harness found it
  description: string;
  status: JobStatus;
  notes: string;
  suggestions: Record<string, Suggestion[]>; // per résumé id
  contacts: Contact[];
  prep: {
    knownFor: string[];
    news: string[];
    questions: string[];
    studyTopics: string[];
    interviewProcess: string;
  };
  appQuestions: { question: string; draft: string }[];
}

export type Workplace = Job["workplace"];

export interface SearchProfile {
  onboarded: boolean; // finished résumé drop + quiz
  roles: string[]; // kinds of jobs wanted, e.g. "Data Analyst"
  yearsExperience: number;
  industries: string[];
  skills: string[]; // skills the user most wants to use
  locations: string[];
  workplaces: Workplace[];
  companySizes: string[];
  needsSponsorship: boolean;
  minSalary: number;
  school: string;
  pastEmployers: string[];
  interests: string[];
  concerns: string[];
  concernsNote: string;
  /** Bumped when a saved profile needs a one-time update; see App's migrate. */
  version?: number;
}

/** Bookkeeping for the daily job search. */
export interface SearchState {
  lastRunAt: string | null; // ISO time of the last finished search
  lastAdded: number;
  lastFound: number;
  failedBoards: string[];
}
