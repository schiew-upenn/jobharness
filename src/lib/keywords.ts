// What a posting is about, as a set of named themes ("user research", "payments"),
// and which of them the résumé shows. A fixed vocabulary, because counting raw words
// picked noise like "curious" and "constantly" on real postings (2026-12-03).
// Rule-based; an AI reader can replace it later.

/** Theme → patterns (regex source, matched at a word start; stems allowed). */
export const THEMES: Record<string, string[]> = {
  // How PMs work
  "roadmaps & prioritization": ["roadmap", "prioritiz", "trade-?offs?"],
  "user research": ["user research", "customer interview", "user interview", "usability", "customer discovery", "product discovery", "user needs", "customer needs", "customer feedback", "user feedback"],
  "experimentation": ["a/b", "experiment", "hypothes", "split test"],
  "data & metrics": ["metric", "analytics", "kpis?\\b", "sql\\b", "dashboard", "data-driven", "data driven", "quantitative", "insights"],
  "launching products": ["launch", "shipp?(ed|ing)\\b", "go-to-market", "gtm\\b", "rollout", "release"],
  "working with engineers": ["engineer", "technical", "architecture", "apis?\\b"],
  "working with design": ["design(er|ers)?\\b", "ux\\b", "user experience", "prototyp"],
  "stakeholders & leadership": ["stakeholder", "cross-functional", "cross functional", "executive", "leadership", "alignment"],
  "product strategy": ["strategy", "strategic", "vision", "market research", "competitive"],
  "writing specs": ["prds?\\b", "product requirement", "specs?\\b", "specification", "requirements", "user stor"],
  "agile delivery": ["agile", "scrum", "sprint", "jira"],
  // What the product is
  "growth & retention": ["growth", "acquisition", "retention", "activation", "conversion", "funnel", "onboarding", "engagement"],
  "B2B / enterprise": ["b2b", "enterprise", "saas", "smb\\b", "sales team"],
  "consumer products": ["consumer", "b2c", "end users?"],
  "platforms & developer tools": ["platform", "developer", "sdks?\\b", "infrastructure", "open source"],
  "AI / machine learning": ["ai\\b", "machine learning", "\\bml\\b", "llms?\\b", "models?\\b", "generative", "agents?\\b"],
  "payments & finance": ["payment", "fintech", "financial", "banking", "billing", "tax", "treasury", "lending", "credit"],
  "healthcare": ["health", "clinical", "patient", "medical", "provider"],
  "pricing & monetization": ["pricing", "monetiz", "revenue", "subscription"],
  "marketplaces": ["marketplace", "two-sided", "buyers", "sellers"],
  "mobile apps": ["ios\\b", "android", "mobile"],
  "security & compliance": ["security", "compliance", "regulat", "privacy", "risk", "fraud", "trust"],
  "operations & internal tools": ["internal tool", "operations", "workflow", "automation", "logistics"],
  "education": ["education", "learning", "students?\\b", "edtech"],
};

const compiled = Object.entries(THEMES).map(([theme, pats]) => [theme, new RegExp(`(^|[^a-z0-9])(${pats.join("|")})`, "i")] as const);

/** The part of a posting about the work itself: from "What you'll do" (or similar) to before benefits/EEO. */
export function focusText(text: string): string {
  const start = text.search(/what you'?ll do|what you will do|responsibilities|in this role|the role|you will|about you|what we'?re looking for|qualifications|you have|you bring/i);
  let s = start > 0 ? text.slice(start) : text;
  const end = s.search(/\b(benefits|perks|equal opportunity|equal employment|pay range|salary range|base salary|compensation range|the annual|we are an equal)/i);
  if (end > 40) s = s.slice(0, end); // not at the very start, where "benefits" could be part of the job's own wording
  return s;
}

/** Themes a text touches. */
export function themesIn(text: string): string[] {
  return compiled.filter(([, re]) => re.test(text)).map(([t]) => t);
}

/** Themes the posting is about (its role description, not its company blurb or benefits). */
export function postingThemes(text: string): string[] {
  return themesIn(focusText(text));
}

/** Which of the posting's themes the résumé shows. */
export function themeOverlap(themes: string[], resumeText: string): { hit: string[]; miss: string[] } {
  const have = new Set(themesIn(resumeText));
  return { hit: themes.filter((t) => have.has(t)), miss: themes.filter((t) => !have.has(t)) };
}
