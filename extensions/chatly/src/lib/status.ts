import { Capability, IntegrationIndex } from "./contract";

export interface StatusInput {
  appPath: string | null;
  index: IntegrationIndex | null;
  indexProblem: "missing" | "unreadable" | "unsupported-version" | null;
  isRunning: boolean;
  integrationsFolder: string;
}

export interface StatusCheck {
  title: string;
  ok: boolean;
  detail: string;
}

const CAPABILITY_TITLES: Record<Capability, string> = {
  [Capability.CREATE]: "Start features directly (Create commands)",
  [Capability.INBOX]: "Long text and files",
  [Capability.INLINE_ANSWERS]: "Answers inside Raycast",
  [Capability.LATEST_ANSWER]: "Copy and paste the last answer",
  [Capability.MODE]: "Pick the agent mode",
  [Capability.WINDOWS]: "Open in a new window",
  [Capability.ARTIFACT_LINKS]: "Open artifacts",
  [Capability.PROJECT_LINKS]: "Open projects",
};

const INDEX_PROBLEMS: Record<NonNullable<StatusInput["indexProblem"]>, string> = {
  missing: "Open Chatly once. If this stays, update Chatly: older versions don't share anything with launchers.",
  unreadable: "Chatly's integration file couldn't be read. Quit and reopen Chatly.",
  "unsupported-version": "This Chatly version uses a newer format. Update the Raycast extension.",
};

export const buildStatusChecks = (input: StatusInput): StatusCheck[] => {
  const { index } = input;
  return [
    {
      title: "Chatly desktop app installed",
      ok: input.appPath !== null,
      detail: input.appPath ?? "Not found. Install Chatly for macOS or Windows.",
    },
    {
      title: "Launcher support",
      ok: index !== null,
      detail: index ? `Chatly ${index.app.version}` : INDEX_PROBLEMS[input.indexProblem ?? "missing"],
    },
    {
      title: "Running",
      ok: input.isRunning,
      detail: input.isRunning ? "Yes" : "Not running. Links still open it.",
    },
    {
      title: "Signed in",
      ok: index?.status.signedIn ?? false,
      detail: index?.status.signedIn ? "Yes" : "Sign in to Chatly to run requests.",
    },
    {
      title: "Let launcher apps see my recent chats",
      ok: index?.status.launcherAccess ?? false,
      detail: index?.status.launcherAccess
        ? "On"
        : "Off. Needed for Search Chats, artifacts, projects, runs, skills and the last answer.",
    },
    {
      title: "Let other apps send messages",
      ok: index?.status.allowSend ?? false,
      detail: index?.status.allowSend
        ? "On"
        : "Off. Prompts are filled in but you send them yourself; inline answers need it on.",
    },
  ];
};

export const buildCapabilityList = (index: IntegrationIndex | null) =>
  Object.values(Capability).map((capability) => ({
    title: CAPABILITY_TITLES[capability],
    ok: index?.capabilities.includes(capability) ?? false,
  }));

export const buildStatusMarkdown = (input: StatusInput) => {
  const checks = buildStatusChecks(input)
    .map((check) => `- ${check.ok ? "✅" : "⚠️"} **${check.title}**: ${check.detail}`)
    .join("\n");
  const capabilities = buildCapabilityList(input.index)
    .map((item) => `- ${item.ok ? "✅" : "▫️"} ${item.title}`)
    .join("\n");
  return `# Chatly Status\n\n${checks}\n\n## Features this Chatly version supports\n\n${capabilities}\n\nCommands that need a missing feature fall back to a new chat, Quick Ask or Chatly on the web.\n\nData folder: \`${input.integrationsFolder}\``;
};
