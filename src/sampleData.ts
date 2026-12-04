// Demo data so every screen has something to show before the job finder and AI
// backend exist. All companies, people and listings are FICTIONAL. The résumé is
// used only by "Use a sample résumé" and by tests.
import type { Job, Resume, SearchProfile } from "./types";

export function sampleResumes(): Resume[] {
  const basics = {
    name: "Alex Rivera (sample)",
    email: "",
    phone: "",
    location: "New York, NY",
    url: "",
  };
  const education = [
    { institution: "State University (sample)", area: "Computer and Information Science", studyType: "MSE (sample)", endDate: "2027" },
  ];
  return [
    {
      id: "r-swe",
      label: "General SWE",
      basics: {
        ...basics,
        summary: "Software engineer who builds full-stack web apps in TypeScript and Python, from database to UI.",
      },
      work: [
        {
          name: "Example Corp (sample)",
          position: "Software Engineering Intern",
          startDate: "2025-06",
          endDate: "2025-08",
          highlights: [
            "Built an internal dashboard in React and TypeScript used by 40 analysts",
            "Wrote SQL reports that cut a weekly manual process from 3 hours to 10 minutes",
          ],
        },
      ],
      education,
      skills: [
        { name: "Languages", keywords: ["Python", "TypeScript", "JavaScript", "Java", "SQL"] },
        { name: "Tools", keywords: ["React", "Node.js", "Git", "Docker", "PostgreSQL"] },
      ],
      projects: [
        {
          name: "Job Search Harness",
          description: "Job-search app: tracker, résumé tailoring, PDF export.",
          highlights: ["React + TypeScript on GitHub Pages, localStorage with a Neon-ready storage layer"],
        },
      ],
    },
    {
      id: "r-data",
      label: "Data & ML",
      basics: {
        ...basics,
        summary: "Data-minded engineer who turns messy data into analyses and models, using Python and SQL.",
      },
      work: [
        {
          name: "Example Corp (sample)",
          position: "Data Intern",
          startDate: "2025-06",
          endDate: "2025-08",
          highlights: [
            "Cleaned and joined 2M rows of customer data with pandas and SQL",
            "Trained a scikit-learn churn model and presented results to the product team",
          ],
        },
      ],
      education,
      skills: [
        { name: "Languages", keywords: ["Python", "SQL", "R"] },
        { name: "Data & ML", keywords: ["pandas", "scikit-learn", "PyTorch", "statistics", "Jupyter"] },
      ],
      projects: [],
    },
  ];
}

/** A new visitor's profile: blank until they drop a résumé and take the quiz. */
export function emptyProfile(): SearchProfile {
  return {
    onboarded: false,
    roles: [],
    version: 2,
    yearsExperience: 0,
    industries: [],
    skills: [],
    locations: [],
    workplaces: ["remote", "hybrid", "onsite"],
    companySizes: [],
    needsSponsorship: false,
    minSalary: 0,
    school: "",
    pastEmployers: [],
    interests: [],
    concerns: [],
    concernsNote: "",
  };
}

/** A filled-in fictional profile, for tests. */
export function sampleProfile(): SearchProfile {
  return {
    onboarded: false,
    roles: ["Product Manager"],
    version: 2,
    yearsExperience: 2,
    industries: ["Fintech", "Healthtech", "Edtech"],
    skills: ["Python", "TypeScript", "React", "SQL"],
    locations: ["New York, NY"],
    workplaces: ["remote", "hybrid", "onsite"],
    companySizes: [],
    needsSponsorship: false,
    minSalary: 90000,
    school: "State University",
    pastEmployers: ["Example Corp"],
    interests: ["developer tools", "health data", "education"],
    concerns: [],
    concernsNote: "",
  };
}

const today = new Date().toISOString().slice(0, 10);

export function sampleJobs(): Job[] {
  return [
    {
      id: "j-harborline",
      sample: true,
      title: "Software Engineer, Payments Platform",
      company: "Harborline Financial",
      industry: "Fintech",
      location: "New York, NY",
      workplace: "hybrid",
      salaryMin: 120000,
      salaryMax: 150000,
      sponsorship: "yes",
      sponsorshipNote: "Listing says “visa sponsorship available.” Public H-1B filings show past sponsorship for engineers.",
      yearsRequired: 2,
      requiredSkills: ["Java", "SQL", "AWS", "REST APIs"],
      niceSkills: ["Kubernetes", "Kafka"],
      url: "https://example.com/jobs/harborline-swe",
      foundAt: today,
      description:
        "Build and run the services that move money for 3M customers. You'll design REST APIs in Java, own PostgreSQL schemas, and deploy on AWS. Small team, high ownership, on-call one week in six.",
      status: "new",
      notes: "",
      suggestions: {
        "r-swe": [
          {
            id: "h1",
            target: { kind: "summary" },
            original: "Software engineer who builds full-stack web apps in TypeScript and Python, from database to UI.",
            proposed: "Backend-leaning software engineer who designs REST APIs and SQL data models, with Java, Python and TypeScript experience.",
            reason: "The role is backend (APIs, schemas). Lead with that instead of full-stack.",
            state: "pending",
          },
          {
            id: "h2",
            target: { kind: "highlight", work: 0, item: 0 },
            original: "Built an internal dashboard in React and TypeScript used by 40 analysts",
            proposed: "Built an internal dashboard and its REST APIs (React, TypeScript, Node.js) used by 40 analysts",
            reason: "“REST APIs” is a required skill; your dashboard almost certainly called one — say so.",
            state: "pending",
          },
          {
            id: "h3",
            target: { kind: "addSkill", group: 1 },
            original: "",
            proposed: "AWS",
            reason: "Required. Add only if true for you (a class project counts).",
            state: "pending",
          },
          {
            id: "h4",
            target: { kind: "addSkill", group: 1 },
            original: "",
            proposed: "Kafka",
            reason: "Nice-to-have. Skip unless you have used it.",
            state: "pending",
          },
        ],
      },
      contacts: [
        { name: "Priya Raman (sample)", role: "Senior Software Engineer", matchOn: ["Same school"], note: "Same school, ’21 — on the payments team." },
        { name: "Marcus Hale (sample)", role: "Engineering Manager, Payments", matchOn: ["Hiring team"], note: "Likely hiring manager for this role." },
        { name: "Dana Okafor (sample)", role: "Recruiter", matchOn: ["Recruiter"], note: "Posts the engineering roles." },
      ],
      prep: {
        knownFor: ["Conservative, reliability-first engineering culture", "Strong internal mobility", "Heavy use of Java and AWS"],
        news: ["Launched instant payouts for small businesses (sample headline)", "Expanding NYC engineering office (sample headline)"],
        questions: [
          "Design an API to transfer money between two accounts. How do you make it idempotent?",
          "Tell me about a time you found and fixed a bug in production.",
          "How would you model accounts and transactions in SQL?",
        ],
        studyTopics: ["Idempotency keys and retries", "SQL transactions and isolation levels", "REST API design", "Java collections and concurrency basics"],
        interviewProcess: "Recruiter call → 60-min coding screen → 4-round onsite (coding ×2, system design, behavioral). Candidate reports say about 3 weeks end to end. (sample)",
      },
      appQuestions: [
        {
          question: "Why do you want to work at Harborline?",
          draft:
            "I want to build systems where correctness matters. At Example Corp I replaced a 3-hour manual report with SQL that runs in 10 minutes, and the part I enjoyed most was making it trustworthy. Payments is that problem at scale — and Harborline's instant-payouts launch shows the team ships for small businesses, which I care about.",
        },
        { question: "Will you now or in the future require visa sponsorship?", draft: "Answer from your Profile: update “needs sponsorship” there." },
      ],
    },
    {
      id: "j-fernbrook",
      sample: true,
      title: "Data Analyst, Clinical Insights",
      company: "Fernbrook Health",
      industry: "Healthtech",
      location: "New York, NY",
      workplace: "onsite",
      salaryMin: 85000,
      salaryMax: 105000,
      sponsorship: "unknown",
      sponsorshipNote: "Listing does not mention sponsorship. Ask the recruiter on the first call.",
      yearsRequired: 1,
      requiredSkills: ["Python", "SQL", "Tableau"],
      niceSkills: ["statistics", "R"],
      url: "https://example.com/jobs/fernbrook-analyst",
      foundAt: today,
      description:
        "Turn clinical and claims data into dashboards that help care teams spot at-risk patients. SQL daily, Python for analysis, Tableau for reporting.",
      status: "new",
      notes: "",
      suggestions: {
        "r-data": [
          {
            id: "f1",
            target: { kind: "addSkill", group: 1 },
            original: "",
            proposed: "Tableau",
            reason: "Required. If you have used Power BI or Looker instead, say that — it transfers.",
            state: "pending",
          },
          {
            id: "f2",
            target: { kind: "addHighlight", work: 0 },
            original: "",
            proposed: "Built weekly dashboards of model results for non-technical stakeholders",
            reason: "Shows the reporting half of the job, not only the analysis half.",
            state: "pending",
          },
        ],
      },
      contacts: [
        { name: "Jordan Lee (sample)", role: "Analytics Manager", matchOn: ["Same school", "New York"], note: "Same school, ’18; runs the clinical insights team." },
      ],
      prep: {
        knownFor: ["Mission-driven: value-based care", "Close work with clinicians"],
        news: ["Partnered with a regional hospital network (sample headline)"],
        questions: ["Walk me through how you'd find patients at risk of readmission.", "Explain a p-value to a nurse manager."],
        studyTopics: ["SQL window functions", "Healthcare data basics (claims, EHR)", "Explaining statistics simply"],
        interviewProcess: "Recruiter call → SQL take-home → panel with analytics and clinical staff. (sample)",
      },
      appQuestions: [],
    },
    {
      id: "j-quillfeather",
      sample: true,
      title: "Frontend Engineer",
      company: "Quillfeather Labs",
      industry: "Edtech",
      location: "Remote (US)",
      workplace: "remote",
      salaryMin: 110000,
      salaryMax: 135000,
      sponsorship: "no",
      sponsorshipNote: "Listing says “unable to sponsor visas at this time.”",
      yearsRequired: 3,
      requiredSkills: ["React", "TypeScript", "CSS"],
      niceSkills: ["accessibility", "GraphQL"],
      url: "https://example.com/jobs/quillfeather-fe",
      foundAt: today,
      description: "Build the writing-feedback editor used by 200k students. React + TypeScript, strong CSS, care for accessibility.",
      status: "saved",
      notes: "",
      suggestions: {
        "r-swe": [
          {
            id: "q1",
            target: { kind: "addSkill", group: 1 },
            original: "",
            proposed: "CSS, accessibility",
            reason: "CSS is required and assumed — list it. Accessibility is a stated value of the team.",
            state: "pending",
          },
        ],
      },
      contacts: [],
      prep: {
        knownFor: ["Product used in classrooms", "Remote-first"],
        news: [],
        questions: ["Build a small accessible dropdown in React.", "How do you keep a large CSS codebase maintainable?"],
        studyTopics: ["ARIA roles", "React performance", "CSS layout"],
        interviewProcess: "Take-home React exercise → pairing session → values interview. (sample)",
      },
      appQuestions: [],
    },
    {
      id: "j-kestrel",
      sample: true,
      title: "ML Engineer, Forecasting",
      company: "Kestrel Grid",
      industry: "Climate & Energy",
      location: "Boston, MA",
      workplace: "hybrid",
      salaryMin: 130000,
      salaryMax: 165000,
      sponsorship: "yes",
      sponsorshipNote: "Listing says sponsorship available.",
      yearsRequired: 2,
      requiredSkills: ["Python", "PyTorch", "SQL", "Kubernetes"],
      niceSkills: ["Spark"],
      url: "https://example.com/jobs/kestrel-ml",
      foundAt: today,
      description: "Forecast electricity demand for grid operators. Train models in PyTorch, serve them on Kubernetes.",
      status: "applied",
      notes: "Applied through the careers page.",
      suggestions: {},
      contacts: [],
      prep: { knownFor: [], news: [], questions: [], studyTopics: ["Time-series forecasting"], interviewProcess: "" },
      appQuestions: [],
    },
  ];
}
