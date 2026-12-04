import { describe, expect, it } from "vitest";
import { parseResume, toYearMonth, yearsOfExperience } from "./parseResume";
import { detectSkills, rankRoles } from "./roles";

// Shaped like text extracted from a typical one-page PDF résumé (fictional person).
const TEXT = `
Jordan Avery
Boston, MA | jordan.avery@example.com | (617) 555-0134 | linkedin.com/in/jordanavery
SUMMARY
Analyst who turns messy data into decisions.
EXPERIENCE
Data Analyst Intern | Example Health
Jun 2024 – Aug 2024
• Built Tableau dashboards tracking readmission rates for 12 clinics
• Cleaned 2M rows of claims data with Python (pandas) and SQL
Research Assistant, University Lab
Sep 2023 - Present
• Ran statistics in R on survey data from 3,000 respondents
EDUCATION
State University, Boston, MA
Master of Science in Data Science, 2026
SKILLS
Languages: Python, SQL, R
Tools: Tableau, Excel, Git
PROJECTS
Readmission Model – predicting 30-day readmissions
• Trained a scikit-learn model on public hospital data
`;

describe("reading a dropped résumé", () => {
  const r = parseResume(TEXT);

  it("finds the contact details", () => {
    expect(r.basics.name).toBe("Jordan Avery");
    expect(r.basics.email).toBe("jordan.avery@example.com");
    expect(r.basics.location).toBe("Boston, MA");
    expect(r.basics.url).toContain("linkedin.com/in/jordanavery");
    expect(r.basics.summary).toContain("messy data");
  });

  it("splits experience into jobs with title, company, dates and bullets", () => {
    expect(r.work).toHaveLength(2);
    expect(r.work[0]).toMatchObject({ position: "Data Analyst Intern", name: "Example Health", startDate: "2024-06", endDate: "2024-08" });
    expect(r.work[0]!.highlights).toHaveLength(2);
    expect(r.work[1]).toMatchObject({ position: "Research Assistant", name: "University Lab", startDate: "2023-09", endDate: "" });
  });

  it("reads education and skills groups", () => {
    expect(r.education[0]).toMatchObject({ institution: "State University", studyType: "Master of Science", area: "Data Science", endDate: "2026" });
    expect(r.skills.find((g) => g.name === "Languages")?.keywords).toEqual(["Python", "SQL", "R"]);
    // pandas and scikit-learn are only in bullets, not the Skills section — still found.
    expect(r.skills.flatMap((g) => g.keywords)).toEqual(expect.arrayContaining(["pandas", "scikit-learn"]));
  });

  it("counts overlapping jobs once when adding up years of experience", () => {
    const years = yearsOfExperience(r, new Date(2024, 8, 1)); // Sep 2024
    // Sep 2023 → Sep 2024 is 12 months; the summer internship overlaps it.
    expect(years).toBe(1);
  });
});

describe("dates and skills", () => {
  it("understands the common résumé date styles", () => {
    expect(toYearMonth("Jun 2024")).toBe("2024-06");
    expect(toYearMonth("September 2023")).toBe("2023-09");
    expect(toYearMonth("06/2022")).toBe("2022-06");
    expect(toYearMonth("2021")).toBe("2021-06");
  });

  it("does not invent skills from ordinary words", () => {
    // "go", "R&D" and "excel at" are not the Go language, R, or Microsoft Excel.
    const found = detectSkills("I go the extra mile in R&D and excel at teamwork");
    expect(found).not.toContain("Go");
    expect(found).not.toContain("R");
    expect(found).not.toContain("Excel");
  });

  it("suggests data roles for a data résumé, ahead of frontend roles", () => {
    const roles = rankRoles(["Python", "SQL", "R", "Tableau", "pandas", "statistics", "Excel"]).map((g) => g.role);
    expect(roles[0]).toBe("Data Analyst");
    expect(roles).not.toContain("Frontend Engineer");
  });
});
