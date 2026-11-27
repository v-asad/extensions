import { Application, getApplications } from "@raycast/api";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { IntegrationIndex, parseIndex } from "../lib/contract";
import { getPreferences } from "./preferences";

const APP_NAME = "Chatly";

export const getDataFolder = () => {
  const { dataFolder } = getPreferences();
  if (dataFolder) return dataFolder;
  if (process.platform === "darwin") return path.join(os.homedir(), "Library", "Application Support", APP_NAME);
  if (process.platform === "win32") {
    return path.join(process.env.APPDATA ?? path.join(os.homedir(), "AppData", "Roaming"), APP_NAME);
  }
  return path.join(os.homedir(), ".config", APP_NAME);
};

export const getIntegrationsFolder = () => path.join(getDataFolder(), "integrations");

export const getIndexPath = () => path.join(getIntegrationsFolder(), "index.json");

/** Matches the installed desktop app by name or bundle; development builds ("Chatly Dev") are ignored. */
const isChatlyApp = (app: Application) => {
  const bundleName = path.basename(app.path).replace(/\.(app|exe|lnk)$/i, "");
  return app.name === APP_NAME || bundleName === APP_NAME;
};

export const findChatlyApp = async () => {
  const apps = await getApplications();
  return apps.find(isChatlyApp) ?? null;
};

export interface IndexReadResult {
  index: IntegrationIndex | null;
  /** Why there's no index, for Check Chatly Status. */
  problem: "missing" | "unreadable" | "unsupported-version" | null;
}

export const readIndex = async (): Promise<IndexReadResult> => {
  let raw: string;
  try {
    raw = await readFile(getIndexPath(), "utf8");
  } catch {
    return { index: null, problem: "missing" };
  }
  try {
    const index = parseIndex(JSON.parse(raw));
    return index ? { index, problem: null } : { index: null, problem: "unsupported-version" };
  } catch {
    return { index: null, problem: "unreadable" };
  }
};

/** The index's pid is only a hint: the process may have exited or the pid been reused. */
export const checkIsAppRunning = (index: IntegrationIndex | null) => {
  const pid = index?.app.pid;
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
};

export interface ChatlyState {
  app: Application | null;
  index: IntegrationIndex | null;
  indexProblem: IndexReadResult["problem"];
}

export const loadChatlyState = async (): Promise<ChatlyState> => {
  const [app, { index, problem }] = await Promise.all([findChatlyApp(), readIndex()]);
  return { app, index, indexProblem: problem };
};
