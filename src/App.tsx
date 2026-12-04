import { useEffect, useMemo, useState } from "react";
import { Icon } from "./components/ui";
import { useStored } from "./lib/useStored";
import { emptyProfile } from "./sampleData";
import { LocalStorageStore } from "./storage/localStorageStore";
import { useJobSearch } from "./lib/useJobSearch";
import type { Job, Resume, SearchProfile } from "./types";
import { AddJobView } from "./views/AddJobView";
import { JobView } from "./views/JobView";
import { MatchesView } from "./views/MatchesView";
import { OnboardingView } from "./views/OnboardingView";
import { PreferencesView } from "./views/PreferencesView";
import { ResumeView } from "./views/ResumeView";

// No database and nothing kept on the device: data lives in this tab's sessionStorage,
// which survives a refresh but is erased when the tab closes. Accounts come later.
const store = new LocalStorageStore(sessionStorage);
// Earlier versions kept data in localStorage for good. Erase it on this device.
for (const k of Object.keys(localStorage)) if (k.startsWith("job-search-harness:")) localStorage.removeItem(k);

/** Hash routes keep the page on refresh: #/, #/job/<id>, #/add, #/resume, #/preferences, #/welcome */
function useRoute(): string {
  const [route, setRoute] = useState(() => location.hash.slice(1) || "/");
  useEffect(() => {
    const on = () => {
      setRoute(location.hash.slice(1) || "/");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  // Old links from before the redesign.
  if (route === "/resumes") return "/resume";
  if (route === "/profile") return "/preferences";
  return route;
}

/** Fills fields added since the profile was saved (e.g. from an older backup). */
export function migrateProfile(saved: SearchProfile): SearchProfile {
  return { ...emptyProfile(), ...saved };
}

const NAV = [
  { href: "/", label: "Matches", icon: "matches" },
  { href: "/resume", label: "My résumé", icon: "resume" },
  { href: "/preferences", label: "Preferences", icon: "prefs" },
] as const;

export function App() {
  const route = useRoute();
  const [jobs, setJobs, jobsErr] = useStored<Job[]>(store, "jobs", () => []);
  const [resumes, setResumes, resumesErr] = useStored<Resume[]>(store, "resumes", () => []);
  const [profile, setProfile, profileErr] = useStored(store, "profile", emptyProfile, migrateProfile);
  const search = useJobSearch(store, jobs, setJobs, profile);
  const error = jobsErr ?? resumesErr ?? profileErr;
  // Bumped when data is replaced wholesale, so forms re-read their fields.
  const [resetCount, setResetCount] = useState(0);

  const updateJob = useMemo(() => (job: Job) => setJobs((all) => all.map((j) => (j.id === job.id ? job : j))), [setJobs]);
  // One résumé per person: the first one. Tailored copies live inside each job.
  const resume: Resume | undefined = resumes?.[0];
  const setResume = (r: Resume) => setResumes((all) => [r, ...all.slice(1)]);

  // No résumé yet (every new visitor): start with the résumé drop, whatever the URL.
  const onboarding = !!profile && !!resumes && (route === "/welcome" || !resume || !profile.onboarded);
  const active = route.startsWith("/resume") ? "/resume" : route.startsWith("/preferences") ? "/preferences" : "/";

  let body;
  if (error) body = <p className="banner banner-error">Couldn't load or save your data: {error}. Nothing was overwritten.</p>;
  else if (!jobs || !resumes || !profile) body = <p className="muted center">Loading…</p>;
  else if (onboarding || !resume)
    body = (
      <OnboardingView
        profile={profile}
        onFinish={(p, r) => {
          setProfile(p);
          if (r) setResumes([r]);
          setResetCount((n) => n + 1);
          location.hash = "/";
        }}
      />
    );
  else if (route.startsWith("/job/")) {
    const job = jobs.find((j) => j.id === decodeURIComponent(route.slice(5)));
    body = job ? (
      <JobView job={job} resume={resume} profile={profile} onChange={updateJob} />
    ) : (
      <p className="center">That job isn't in your matches anymore. <a href="#/">Back to Matches</a></p>
    );
  } else if (route === "/add") body = <AddJobView onAdd={(j) => { setJobs((all) => [j, ...all]); location.hash = `/job/${j.id}`; }} />;
  else if (route === "/resume") body = <ResumeView key={resetCount} resume={resume} onChange={setResume} />;
  else if (route === "/preferences")
    body = (
      <PreferencesView
        key={resetCount}
        profile={profile}
        onChange={setProfile}
        store={store}
        onClearAll={() => {
          sessionStorage.clear();
          location.hash = "/";
          location.reload();
        }}
      />
    );
  else body = <MatchesView jobs={jobs} resume={resume} profile={profile} search={search} />;

  return (
    <>
      <header className="appbar">
        <div className="appbar-inner">
          <a href="#/" className="brand"><span className="brand-mark" aria-hidden />Job Search</a>
          {!onboarding && (
            <nav className="topnav" aria-label="Main">
              {NAV.map((n) => (
                <a key={n.href} href={`#${n.href}`} aria-current={active === n.href ? "page" : undefined}>{n.label}</a>
              ))}
            </nav>
          )}
        </div>
      </header>
      <main className="page">{body}</main>
      {!onboarding && (
        <nav className="tabbar" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.href} href={`#${n.href}`} aria-current={active === n.href ? "page" : undefined}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </a>
          ))}
        </nav>
      )}
    </>
  );
}
