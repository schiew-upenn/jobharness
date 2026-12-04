// Which kinds of jobs a résumé points to, from its skills. Used to build the
// onboarding quiz. A rule table today; an AI reading can replace it later.
import { hasSkill } from "./match";

export const ROLES: { role: string; skills: string[] }[] = [
  { role: "Software Engineer", skills: ["Java", "Python", "C++", "Go", "SQL", "Git", "REST APIs", "Docker", "AWS", "TypeScript", "Node.js", "C#"] },
  { role: "Frontend Engineer", skills: ["React", "TypeScript", "JavaScript", "CSS", "HTML", "Vue", "Angular", "Next.js", "Figma", "accessibility"] },
  { role: "Full-Stack Engineer", skills: ["React", "Node.js", "TypeScript", "JavaScript", "SQL", "PostgreSQL", "MongoDB", "REST APIs", "Docker"] },
  { role: "Data Analyst", skills: ["SQL", "Excel", "Tableau", "Power BI", "Python", "pandas", "statistics", "R", "Looker"] },
  { role: "Data Scientist", skills: ["Python", "pandas", "scikit-learn", "statistics", "R", "machine learning", "SQL", "Jupyter", "NumPy"] },
  { role: "Machine Learning Engineer", skills: ["PyTorch", "TensorFlow", "Python", "machine learning", "deep learning", "Kubernetes", "MLOps", "NLP", "LLM"] },
  { role: "Data Engineer", skills: ["SQL", "Spark", "Airflow", "Python", "Kafka", "dbt", "Snowflake", "AWS", "ETL"] },
  { role: "DevOps / Cloud Engineer", skills: ["AWS", "Docker", "Kubernetes", "Terraform", "Linux", "CI/CD", "GCP", "Azure"] },
  { role: "Mobile Engineer", skills: ["Swift", "Kotlin", "iOS", "Android", "React Native", "Flutter"] },
  { role: "Product Manager", skills: ["product management", "product strategy", "roadmap", "user research", "A/B testing", "experimentation", "SQL", "analytics", "Amplitude", "Mixpanel", "go-to-market", "prioritization", "PRDs", "OKRs", "Jira", "stakeholder management", "Agile", "cross-functional"] },
  { role: "UX / Product Designer", skills: ["Figma", "user research", "prototyping", "UX", "UI design", "Adobe"] },
  { role: "Business Analyst", skills: ["Excel", "SQL", "Tableau", "Power BI", "requirements", "stakeholder management", "PowerPoint"] },
  { role: "Security Engineer", skills: ["security", "cryptography", "penetration testing", "Linux", "networking"] },
  { role: "Research Engineer", skills: ["research", "PyTorch", "C++", "publications", "Python", "machine learning"] },
  { role: "Consultant", skills: ["PowerPoint", "Excel", "stakeholder management", "strategy", "client"] },
];

const EXTRA = [
  "Rust", "Ruby", "PHP", "Scala", "MATLAB", "Haskell", "OCaml", "GraphQL", "Redis", "MySQL", "Firebase", "Supabase",
  "Neon", "Vite", "Django", "Flask", "FastAPI", ".NET", "Jest", "Vitest", "Playwright", "Selenium", "Hadoop", "BigQuery",
  "Databricks", "LangChain", "computer vision", "GitHub", "Bash", "Unity", "Kafka", "SAS", "SPSS", "Stata", "Salesforce",
];

/** Short or common-word skills that only count when listed in a Skills section,
 *  never when they appear in running text ("go to market", "R&D", "swift delivery"). */
const AMBIGUOUS = new Set(["c", "r", "go", "swift", "spring", "express", "rust", "client", "strategy", "research", "security", "requirements", "networking", "ux", "excel"]);

export const KNOWN_SKILLS: string[] = [...new Set([...ROLES.flatMap((r) => r.skills), ...EXTRA])];

/** Known skills mentioned anywhere in the text (unambiguous ones only). */
export function detectSkills(text: string): string[] {
  const t = text.toLowerCase();
  return KNOWN_SKILLS.filter((s) => !AMBIGUOUS.has(s.toLowerCase()) && hasSkill(t, s));
}

export interface RoleGuess {
  role: string;
  matched: string[];
}

/** Roles ranked by how many of their typical skills the person has. */
export function rankRoles(skills: string[], limit = 6): RoleGuess[] {
  const have = new Set(skills.map((s) => s.toLowerCase()));
  return ROLES.map((r) => ({ role: r.role, matched: r.skills.filter((s) => have.has(s.toLowerCase())) }))
    .filter((g) => g.matched.length > 0)
    .sort((a, b) => b.matched.length - a.matched.length)
    .slice(0, limit);
}
