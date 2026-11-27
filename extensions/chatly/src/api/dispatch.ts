import { Application, Clipboard, open, showHUD, showToast, Toast } from "@raycast/api";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { InboxRequest, MAX_FILE_BYTES, MAX_FILES } from "../lib/contract";
import { DOWNLOAD_URL, WEB_APP_URL } from "../lib/features";
import { buildInboxLink } from "../lib/links";
import { ChatlyRequest, InboxDraft, Plan, PlanEnvironment, planRequest } from "../lib/plan";
import { ChatlyState, getIntegrationsFolder, loadChatlyState } from "./chatly";
import { getPreferences } from "./preferences";

const execFileAsync = promisify(execFile);

export const buildEnvironment = (state: ChatlyState): PlanEnvironment => ({
  installed: state.app !== null,
  capabilities: new Set(state.index?.capabilities ?? []),
  createFeatures: new Set(state.index?.createFeatures ?? []),
  webFallback: getPreferences().webFallback,
  allowSend: state.index?.status.allowSend,
});

export const checkHasCapability = (state: ChatlyState, capability: string) =>
  state.app !== null && (state.index?.capabilities ?? []).includes(capability);

/** Keeps files the app would accept (same limits as Open With): existing regular files ≤ 100 MB, at most 20. */
export const filterAttachableFiles = async (paths: string[]) => {
  const checked = await Promise.all(
    paths.map(async (filePath) => {
      try {
        const info = await stat(filePath);
        return info.isFile() && info.size <= MAX_FILE_BYTES ? filePath : null;
      } catch {
        return null;
      }
    }),
  );
  const valid = checked.filter((filePath): filePath is string => filePath !== null);
  const files = valid.slice(0, MAX_FILES);
  return { files, skipped: paths.length - files.length };
};

/** Written to a temp name first so the app never reads a half-written request. */
export const writeInboxRequest = async (draft: InboxDraft) => {
  const request: InboxRequest = { ...draft, id: randomUUID(), createdAt: new Date().toISOString() };
  const folder = path.join(getIntegrationsFolder(), "inbox");
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const target = path.join(folder, `${request.id}.json`);
  const temp = `${target}.tmp`;
  await writeFile(temp, JSON.stringify(request), { encoding: "utf8", mode: 0o600 });
  await rename(temp, target);
  return request;
};

/** Opens a link without bringing Chatly to the front (macOS); elsewhere the app decides about focus. */
export const openInBackground = async (url: string) => {
  if (process.platform === "darwin") {
    await execFileAsync("open", ["-g", url]);
    return;
  }
  await open(url);
};

const openFilesWithApp = async (files: string[], app: Application) => {
  if (process.platform === "darwin") {
    await execFileAsync("open", ["-a", app.path, ...files]);
    return;
  }
  for (const file of files) await open(file, app);
};

export const showNotInstalledToast = async () => {
  await showToast({
    style: Toast.Style.Failure,
    title: "Chatly isn't installed",
    message: "Install the Chatly desktop app, or turn on Web Fallback in the extension preferences.",
    primaryAction: { title: "Download Chatly", onAction: () => open(DOWNLOAD_URL) },
    secondaryAction: { title: "Open Chatly on the Web", onAction: () => open(WEB_APP_URL) },
  });
};

export const executePlan = async (plan: Plan, app: Application | null, note = "") => {
  const hud = async (message: string) => showHUD(note ? `${message} ${note}` : message);
  switch (plan.kind) {
    case "not-installed":
      await showNotInstalledToast();
      return false;
    case "link":
    case "web":
      if (plan.copyText) await Clipboard.copy(plan.copyText);
      await open(plan.url);
      await hud(plan.message);
      return true;
    case "inbox": {
      const request = await writeInboxRequest(plan.draft);
      await open(buildInboxLink(request.id));
      await hud(plan.message);
      return true;
    }
    case "files":
      if (!app) return false;
      if (plan.copyText) await Clipboard.copy(plan.copyText);
      await openFilesWithApp(plan.files, app);
      await hud(plan.message);
      return true;
  }
};

/** Sends a request to Chatly the best way the installed app allows, then closes Raycast with a HUD. */
export const sendToChatly = async (request: ChatlyRequest, knownState?: ChatlyState) => {
  const state = knownState ?? (await loadChatlyState());
  let note = "";
  let prepared = request;
  if (request.files && request.files.length > 0) {
    const { files, skipped } = await filterAttachableFiles(request.files);
    prepared = { ...request, files };
    if (skipped > 0) note = `(${skipped} file${skipped === 1 ? "" : "s"} skipped)`;
  }
  const plan = planRequest(prepared, buildEnvironment(state));
  return executePlan(plan, state.app, note);
};

/** Opens a chatly:// link for navigation (chat, page, artifact), with the web app as the fallback. */
export const openInChatly = async ({
  link,
  webPath,
  state,
  message = "Opened in Chatly",
}: {
  link: string;
  webPath: string;
  state?: ChatlyState;
  message?: string;
}) => {
  const current = state ?? (await loadChatlyState());
  if (current.app) {
    await open(link);
    await showHUD(message);
    return;
  }
  if (getPreferences().webFallback) {
    await open(`${WEB_APP_URL}${webPath}`);
    await showHUD("Opened Chatly on the web");
    return;
  }
  await showNotInstalledToast();
};
