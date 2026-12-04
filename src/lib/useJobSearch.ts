// The job search: reads every company board in BOARDS, keeps postings for the
// visitor's roles in the US, and merges them into their jobs. Runs by itself once
// they have picked roles, and again when the last search is SEARCH_EVERY_HOURS old.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Store } from "../storage/store";
import type { Job, SearchProfile, SearchState } from "../types";
import { BOARDS, isCandidate, listPostings, mergeSearch, pool, toJob, withDetails, type Posting } from "./jobSources";
import { useStored } from "./useStored";

export const SEARCH_EVERY_HOURS = 20;

const initialState = (): SearchState => ({ lastRunAt: null, lastAdded: 0, lastFound: 0, failedBoards: [] });

export interface SearchProgress {
  done: number;
  total: number;
  stage: "boards" | "details";
}

export function useJobSearch(store: Store, jobs: Job[] | undefined, setJobs: (f: (all: Job[]) => Job[]) => void, profile: SearchProfile | undefined) {
  const [state, setState] = useStored(store, "search", initialState);
  const [progress, setProgress] = useState<SearchProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;

  const run = useCallback(async () => {
    if (running.current || !profile || !jobsRef.current) return;
    const roles = profile.roles;
    if (!roles.length) {
      setError("Pick the kinds of jobs you want in Preferences first.");
      return;
    }
    running.current = true;
    setError(null);
    try {
      let done = 0;
      setProgress({ done, total: BOARDS.length, stage: "boards" });
      const lists = await pool(BOARDS, 8, (b) => listPostings(b), () => setProgress({ done: ++done, total: BOARDS.length, stage: "boards" }));
      const failedBoards = BOARDS.filter((_, i) => lists[i]?.status === "rejected").map((b) => b.company);
      if (failedBoards.length === BOARDS.length) throw new Error("Couldn't reach any job board. Check your internet connection.");

      const candidates = lists.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).filter((p) => isCandidate(p, roles));
      // Greenhouse lists titles only; fetch descriptions for the ones the user would see.
      done = 0;
      setProgress({ done, total: candidates.length, stage: "details" });
      const detailed = await pool(candidates, 10, (p) => withDetails(p), () => setProgress({ done: ++done, total: candidates.length, stage: "details" }));
      const postings: Posting[] = detailed.map((r, i) => (r.status === "fulfilled" ? r.value : candidates[i]!));

      const today = new Date().toLocaleDateString("en-CA"); // local YYYY-MM-DD (UTC showed tomorrow's date in the evening)
      const found = postings.map((p) => toJob(p, today));
      const { added } = mergeSearch(jobsRef.current ?? [], found);
      setJobs((all) => mergeSearch(all, found).jobs);
      setState({ lastRunAt: new Date().toISOString(), lastAdded: added.length, lastFound: found.length, failedBoards });
      notify(added);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      running.current = false;
      setProgress(null);
    }
  }, [profile, setJobs, setState]);

  // Search as soon as the visitor has finished setup, and again when the last search is old.
  const ready = !!state && !!jobs && !!profile?.onboarded && profile.roles.length > 0;
  useEffect(() => {
    if (!ready || !state) return;
    const age = state.lastRunAt ? Date.now() - Date.parse(state.lastRunAt) : Infinity;
    if (age > SEARCH_EVERY_HOURS * 3600_000) void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return { state, progress, error, run };
}

/** Asks once for permission to show alerts. Call from a click. */
export async function enableAlerts(): Promise<NotificationPermission | "unsupported"> {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}

function notify(added: Job[]) {
  if (!added.length || !("Notification" in window) || Notification.permission !== "granted") return;
  const first = added[0]!;
  const body = added.length === 1 ? `${first.title} at ${first.company}` : `${first.title} at ${first.company}, and ${added.length - 1} more`;
  const n = new Notification(`${added.length} new matching ${added.length === 1 ? "job" : "jobs"}`, { body, tag: "job-search" });
  n.onclick = () => {
    window.focus();
    location.hash = "/";
  };
}
