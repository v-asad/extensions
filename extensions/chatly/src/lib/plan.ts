import {
  Capability,
  Feature,
  INBOX_PROMPT_MAX_LENGTH,
  InboxAction,
  InboxRequest,
  Mode,
  OptionValue,
  PROMPT_MAX_LENGTH,
  SCHEMA_VERSION,
  SOURCE,
} from "./contract";
import { FEATURES } from "./features";
import {
  buildCreateLink,
  buildNewLink,
  buildQuickAskLink,
  buildWebUrl,
  getDashboard,
  truncatePrompt,
  WEB_PROMPT_MAX_LENGTH,
} from "./links";

export enum RequestAction {
  NEW = "new",
  CREATE = "create",
  QUICK_ASK = "quick-ask",
}

export interface ChatlyRequest {
  action: RequestAction;
  /** Required for `create`. */
  feature?: Feature;
  prompt: string;
  submit: boolean;
  mode?: Mode;
  window?: "new";
  projectId?: string;
  skill?: { id: string; name: string };
  options?: Record<string, OptionValue>;
  /** Human-readable options, folded into the prompt when the app can't take them as options. */
  optionLabels?: string[];
  files?: string[];
}

export interface PlanEnvironment {
  installed: boolean;
  capabilities: ReadonlySet<string>;
  createFeatures: ReadonlySet<string>;
  webFallback: boolean;
  /** "Let other apps send messages", when the index shares it. */
  allowSend?: boolean;
}

export type InboxDraft = Omit<InboxRequest, "id" | "createdAt">;

export type Plan =
  | { kind: "link"; url: string; copyText?: string; message: string }
  | { kind: "inbox"; draft: InboxDraft; message: string }
  | { kind: "files"; files: string[]; copyText?: string; message: string }
  | { kind: "web"; url: string; copyText?: string; message: string }
  | { kind: "not-installed" };

const MESSAGES = {
  sent: "Sent to Chatly",
  opened: "Opened in Chatly",
  sendOff: "Opened in Chatly. Turn on “Let other apps send messages” to send right away",
  longCopied: "Opened in Chatly. The full text is on your clipboard (too long for a link)",
  filesOpened: "Files opened in Chatly. Your prompt is on the clipboard, paste it in the chat",
  web: "Opened Chatly on the web",
  webCopied: "Opened Chatly on the web. The full text is on your clipboard",
  webFiles: "Opened Chatly on the web. Attach your files there; your prompt is on the clipboard",
};

/**
 * The prompt for a plain agent chat when the app can't start the feature itself: the
 * feature's lead plus the options in words, e.g. "Create a slide presentation (10 slides): …".
 */
export const buildFeaturePrompt = ({
  feature,
  prompt,
  optionLabels = [],
  skill,
}: Pick<ChatlyRequest, "feature" | "prompt" | "optionLabels" | "skill">) => {
  const body = prompt.trim();
  if (skill) return body ? `Use my “${skill.name}” skill.\n\n${body}` : `Use my “${skill.name}” skill.`;
  const lead = feature ? FEATURES[feature].lead : "";
  if (!lead) return body;
  const details = optionLabels.length > 0 ? ` (${optionLabels.join(", ")})` : "";
  return body ? `${lead}${details}: ${body}` : `${lead}${details}.`;
};

const resultMessage = (submit: boolean, env: PlanEnvironment) => {
  if (!submit) return MESSAGES.opened;
  return env.allowSend === false ? MESSAGES.sendOff : MESSAGES.sent;
};

const planWeb = (request: ChatlyRequest): Plan => {
  const isCreate = request.action === RequestAction.CREATE;
  const path = getDashboard(isCreate ? request.feature : undefined);
  const prompt = isCreate && request.skill ? buildFeaturePrompt(request) : request.prompt.trim();
  const isLong = prompt.length > WEB_PROMPT_MAX_LENGTH;
  const hasFiles = (request.files?.length ?? 0) > 0;
  const url = buildWebUrl(path, isLong ? truncatePrompt(prompt, WEB_PROMPT_MAX_LENGTH) : prompt);
  if (hasFiles) return { kind: "web", url, copyText: prompt || undefined, message: MESSAGES.webFiles };
  if (isLong) return { kind: "web", url, copyText: prompt, message: MESSAGES.webCopied };
  return { kind: "web", url, message: MESSAGES.web };
};

const linkWithLength = (prompt: string, build: (prompt: string) => string, message: string): Plan => {
  if (prompt.length <= PROMPT_MAX_LENGTH) return { kind: "link", url: build(prompt), message };
  return {
    kind: "link",
    url: build(truncatePrompt(prompt, PROMPT_MAX_LENGTH)),
    copyText: prompt,
    message: MESSAGES.longCopied,
  };
};

const inboxDraft = (request: ChatlyRequest, action: InboxAction, prompt: string): InboxDraft => {
  const options: Record<string, OptionValue> = { ...request.options };
  if (request.skill) options.skill = request.skill.id;
  return {
    schemaVersion: SCHEMA_VERSION,
    source: SOURCE,
    action,
    feature: action === InboxAction.CREATE ? request.feature : undefined,
    prompt: prompt.slice(0, INBOX_PROMPT_MAX_LENGTH),
    submit: request.submit,
    mode: request.mode,
    window: request.window,
    projectId: request.projectId,
    options: Object.keys(options).length > 0 ? options : undefined,
    files: request.files && request.files.length > 0 ? request.files : undefined,
  };
};

/**
 * Decides how a request reaches Chatly given what the installed app supports: a link, an
 * inbox request, files opened with the app, the web app, or nothing (not installed).
 */
export const planRequest = (request: ChatlyRequest, env: PlanEnvironment): Plan => {
  if (!env.installed) return env.webFallback ? planWeb(request) : { kind: "not-installed" };

  const has = (capability: Capability) => env.capabilities.has(capability);
  const files = request.files ?? [];
  const hasFiles = files.length > 0;
  const prompt = request.prompt.trim();

  if (request.action === RequestAction.QUICK_ASK) {
    if (prompt.length > PROMPT_MAX_LENGTH && has(Capability.INBOX)) {
      return { kind: "inbox", draft: inboxDraft(request, InboxAction.QUICK_ASK, prompt), message: MESSAGES.opened };
    }
    return linkWithLength(prompt, buildQuickAskLink, MESSAGES.opened);
  }

  const isCreate = request.action === RequestAction.CREATE && request.feature !== undefined;
  const filesNeedInbox = hasFiles && !has(Capability.INBOX);
  const canCreate =
    isCreate && has(Capability.CREATE) && env.createFeatures.has(request.feature as Feature) && !filesNeedInbox;
  const needsInbox = hasFiles || prompt.length > PROMPT_MAX_LENGTH;
  const message = resultMessage(request.submit, env);

  if (canCreate) {
    const feature = request.feature as Feature;
    if (needsInbox && has(Capability.INBOX)) {
      return { kind: "inbox", draft: inboxDraft(request, InboxAction.CREATE, prompt), message };
    }
    const options: Record<string, OptionValue> = { ...request.options };
    if (feature === Feature.AGENT) {
      if (request.skill) options.skill = request.skill.id;
      if (request.mode && has(Capability.MODE)) options.mode = request.mode;
      if (request.projectId && has(Capability.PROJECT_LINKS)) options.projectId = request.projectId;
    }
    const window = request.window && has(Capability.WINDOWS) ? request.window : undefined;
    return linkWithLength(
      prompt,
      (text) => buildCreateLink({ feature, prompt: text, submit: request.submit, window, options }),
      message,
    );
  }

  const chatPrompt = isCreate ? buildFeaturePrompt(request) : prompt;
  const useInbox = (hasFiles || chatPrompt.length > PROMPT_MAX_LENGTH) && has(Capability.INBOX);
  if (useInbox) {
    const draft = inboxDraft({ ...request, skill: undefined, options: undefined }, InboxAction.NEW, chatPrompt);
    return { kind: "inbox", draft, message };
  }
  if (hasFiles) return { kind: "files", files, copyText: chatPrompt || undefined, message: MESSAGES.filesOpened };

  const mode = request.mode && has(Capability.MODE) ? request.mode : undefined;
  const window = request.window && has(Capability.WINDOWS) ? request.window : undefined;
  const projectId = request.projectId && has(Capability.PROJECT_LINKS) ? request.projectId : undefined;
  return linkWithLength(
    chatPrompt,
    (text) => buildNewLink({ prompt: text, submit: request.submit, mode, window, projectId }),
    message,
  );
};
