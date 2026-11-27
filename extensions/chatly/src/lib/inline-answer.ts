import { Answer, AnswerErrorCode } from "./contract";

export type InlinePhase = "starting" | "waiting" | "streaming" | "done" | "error" | "not-installed" | "timeout";

export const INLINE_ERROR_TEXT: Record<string, string> = {
  [AnswerErrorCode.SEND_NOT_ALLOWED]:
    "Chatly can't send messages for other apps yet. Turn on **Let other apps send messages** in Chatly's Settings > Preferences > Desktop app.",
  [AnswerErrorCode.CONSENT_DENIED]: "Raycast isn't allowed to start chats. You can change this in Chatly's settings.",
  [AnswerErrorCode.SIGNED_OUT]: "Sign in to the Chatly desktop app, then ask again.",
  [AnswerErrorCode.LIMIT_REACHED]:
    "You've reached your plan's limit in Chatly. Open Chatly to upgrade or to see when your limit resets.",
};

const GENERIC_ERROR = "Something went wrong in Chatly. Try again, or continue in Chatly.";

const quote = (text: string) =>
  text
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");

export const getInlineErrorText = (errorCode: string | null | undefined) =>
  INLINE_ERROR_TEXT[errorCode ?? ""] ?? GENERIC_ERROR;

/** The Detail markdown for Ask Chatly Inline: the question, then the answer so far or why there isn't one. */
export const buildInlineAnswerMarkdown = ({
  question,
  phase,
  answer,
}: {
  question: string;
  phase: InlinePhase;
  answer: Answer | null;
}) => {
  const text = answer?.text ?? "";
  let body: string;
  if (phase === "not-installed")
    body = "## Chatly isn't installed\n\nInstall the Chatly desktop app to get answers here.";
  else if (phase === "timeout" && !text)
    body =
      "## Chatly didn't answer\n\nMake sure the Chatly desktop app is open, signed in and up to date, then try again. You can also ask in Quick Ask.";
  else if (phase === "error" && !text) body = `## Couldn't get an answer\n\n${getInlineErrorText(answer?.errorCode)}`;
  else if (phase === "error") body = `${text}\n\n---\n\n_${getInlineErrorText(answer?.errorCode)}_`;
  else if (!text) body = "_Asking Chatly…_";
  else body = text;
  return `${quote(question)}\n\n${body}`;
};
