import { Feature, Mode, OptionValue, SOURCE } from "./contract";
import { DEFAULT_DASHBOARD, FEATURES, WEB_APP_URL } from "./features";

export const SCHEME = "chatly://";

type QueryValue = string | number | boolean | undefined | null;

/** Encodes with %20 rather than `+`, so the app's decoder can't turn a literal plus into a space. */
export const toQuery = (params: Record<string, QueryValue>) => {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return parts.length > 0 ? `?${parts.join("&")}` : "";
};

export interface CommonLinkParams {
  submit?: boolean;
  window?: "new";
}

export const buildNewLink = ({
  prompt,
  submit,
  mode,
  window,
  projectId,
}: CommonLinkParams & { prompt?: string; mode?: Mode; projectId?: string }) =>
  `${SCHEME}new${toQuery({
    prompt,
    submit: submit ? "true" : undefined,
    mode,
    window,
    projectId,
    source: SOURCE,
  })}`;

export const buildCreateLink = ({
  feature,
  prompt,
  submit,
  window,
  options = {},
}: CommonLinkParams & { feature: Feature; prompt?: string; options?: Record<string, OptionValue> }) =>
  `${SCHEME}create/${feature}${toQuery({
    prompt,
    submit: submit ? "true" : undefined,
    window,
    source: SOURCE,
    ...options,
  })}`;

export const buildQuickAskLink = (prompt?: string) => `${SCHEME}quick-ask${toQuery({ prompt })}`;

export const buildChatLink = (chatId: string, window?: "new") =>
  `${SCHEME}chat/${encodeURIComponent(chatId)}${toQuery({ window })}`;

export const buildArtifactLink = (artifactId: string, window?: "new") =>
  `${SCHEME}artifact/${encodeURIComponent(artifactId)}${toQuery({ window })}`;

export const buildProjectLink = (projectId: string, window?: "new") =>
  `${SCHEME}project/${encodeURIComponent(projectId)}${toQuery({ window })}`;

export const buildOpenLink = (path: string) => `${SCHEME}open${toQuery({ path })}`;

export const buildInboxLink = (requestId: string) => `${SCHEME}inbox/${encodeURIComponent(requestId)}`;

export const WEB_PROMPT_MAX_LENGTH = 2_000;

export const buildWebUrl = (path: string, prompt?: string) => `${WEB_APP_URL}${path}${toQuery({ prompt })}`;

export const getDashboard = (feature: Feature | undefined) =>
  feature ? FEATURES[feature].dashboard : DEFAULT_DASHBOARD;

export const buildWebChatPath = (chatId: string) => `/agent/${encodeURIComponent(chatId)}`;

export const buildWebProjectPath = (projectId: string) => `/project/${encodeURIComponent(projectId)}`;

/** Cuts at a whitespace boundary when one is near the limit, so words aren't split. */
export const truncatePrompt = (prompt: string, max: number) => {
  if (prompt.length <= max) return prompt;
  const slice = prompt.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > max * 0.9 ? slice.slice(0, lastSpace) : slice;
  return `${cut}…`;
};
