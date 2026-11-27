import { IndexRun, RunStatus } from "./contract";

export interface RunGroups {
  needsInput: IndexRun[];
  running: IndexRun[];
  finished: IndexRun[];
}

/** Needs-input first (they block on the user), then running, then the latest finished or failed. */
export const groupRuns = (runs: IndexRun[]): RunGroups => {
  const byStart = (a: IndexRun, b: IndexRun) => b.startedAt.localeCompare(a.startedAt);
  const byEnd = (a: IndexRun, b: IndexRun) => (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt);
  return {
    needsInput: runs.filter((run) => run.status === RunStatus.NEEDS_INPUT).sort(byStart),
    running: runs.filter((run) => run.status === RunStatus.RUNNING).sort(byStart),
    finished: runs.filter((run) => run.status === RunStatus.FINISHED || run.status === RunStatus.FAILED).sort(byEnd),
  };
};

export const RUN_STATUS_TITLES: Record<RunStatus, string> = {
  [RunStatus.RUNNING]: "Running",
  [RunStatus.NEEDS_INPUT]: "Needs input",
  [RunStatus.FINISHED]: "Finished",
  [RunStatus.FAILED]: "Failed",
};
