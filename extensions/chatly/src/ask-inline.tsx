import { Action, ActionPanel, Detail, Icon, LaunchProps, open } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { randomUUID } from "node:crypto";
import { useEffect, useRef, useState } from "react";
import { deleteAnswer, readAnswer } from "./api/answers";
import { loadChatlyState } from "./api/chatly";
import { checkHasCapability, openInBackground, sendToChatly, writeInboxRequest } from "./api/dispatch";
import { getPreferences } from "./api/preferences";
import {
  Answer,
  AnswerErrorCode,
  AnswerStatus,
  Capability,
  InboxAction,
  isMode,
  SCHEMA_VERSION,
  SOURCE,
} from "./lib/contract";
import { buildChatLink, buildInboxLink, buildOpenLink } from "./lib/links";
import { RequestAction } from "./lib/plan";
import { CheckStatusAction, DownloadChatlyAction, OpenDesktopSettingsAction } from "./components/common-actions";
import { SHORTCUTS } from "./components/shortcuts";

type Props = LaunchProps<{ arguments: { question: string; mode?: string } }>;

const POLL_INTERVAL_MS = 400;
/** How long to wait for the app to pick the request up before suggesting it isn't running or is too old. */
const PICKUP_TIMEOUT_MS = 20_000;
const STALL_TIMEOUT_MS = 120_000;

type Phase = "starting" | "waiting" | "streaming" | "done" | "error" | "not-installed" | "timeout";

const ERROR_TEXT: Record<string, string> = {
  [AnswerErrorCode.SEND_NOT_ALLOWED]:
    "Chatly can't send messages for other apps yet. Turn on **Let other apps send messages** in Chatly's Settings > Preferences > Desktop app.",
  [AnswerErrorCode.CONSENT_DENIED]: "Raycast isn't allowed to start chats. You can change this in Chatly's settings.",
  [AnswerErrorCode.SIGNED_OUT]: "Sign in to the Chatly desktop app, then ask again.",
  [AnswerErrorCode.LIMIT_REACHED]: "You've reached your plan's limit in Chatly.",
};

const quote = (text: string) =>
  text
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");

export default function Command(props: Props) {
  const question = (props.arguments?.question || props.fallbackText || "").trim();
  const modeArgument = props.arguments?.mode;
  const [phase, setPhase] = useState<Phase>("starting");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const hasStarted = useRef(false);
  const timer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    const preferences = getPreferences();
    const mode = isMode(modeArgument) ? modeArgument : preferences.defaultMode;

    const start = async () => {
      const state = await loadChatlyState();
      if (!state.app || !checkHasCapability(state, Capability.INLINE_ANSWERS)) {
        const isSent = await sendToChatly({ action: RequestAction.QUICK_ASK, prompt: question, submit: false }, state);
        if (!isSent) setPhase("not-installed");
        return;
      }
      const answerId = randomUUID();
      const request = await writeInboxRequest({
        schemaVersion: SCHEMA_VERSION,
        source: SOURCE,
        action: InboxAction.ASK_INLINE,
        prompt: question,
        submit: true,
        mode,
        answerId,
      });
      await openInBackground(buildInboxLink(request.id));
      setPhase("waiting");

      const startedAt = Date.now();
      let lastChange = Date.now();
      let lastText = "";
      timer.current = setInterval(async () => {
        const current = await readAnswer(answerId);
        const now = Date.now();
        if (!current) {
          if (now - startedAt > PICKUP_TIMEOUT_MS) {
            if (timer.current) clearInterval(timer.current);
            setPhase("timeout");
          }
          return;
        }
        if (current.text !== lastText) {
          lastText = current.text;
          lastChange = now;
        }
        setAnswer(current);
        if (current.status === AnswerStatus.DONE || current.status === AnswerStatus.ERROR) {
          if (timer.current) clearInterval(timer.current);
          setPhase(current.status === AnswerStatus.DONE ? "done" : "error");
          await deleteAnswer(answerId);
          return;
        }
        if (current.status === AnswerStatus.STREAMING) setPhase("streaming");
        if (now - lastChange > STALL_TIMEOUT_MS) {
          if (timer.current) clearInterval(timer.current);
          setPhase("timeout");
        }
      }, POLL_INTERVAL_MS);
    };

    start().catch(async (error) => {
      setPhase("error");
      await showFailureToast(error, { title: "Couldn't reach Chatly" });
    });
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const text = answer?.text ?? "";
  const isBusy = phase === "starting" || phase === "waiting" || phase === "streaming";
  const chatLink = answer?.chatId ? buildChatLink(answer.chatId, getPreferences().window) : null;

  let body: string;
  if (phase === "not-installed")
    body = "## Chatly isn't installed\n\nInstall the Chatly desktop app to get answers here.";
  else if (phase === "timeout" && !text)
    body =
      "## Chatly didn't answer\n\nMake sure the Chatly desktop app is open, signed in and up to date, then try again. You can also ask in Quick Ask.";
  else if (phase === "error" && !text)
    body = `## Couldn't get an answer\n\n${ERROR_TEXT[answer?.errorCode ?? ""] ?? "Something went wrong in Chatly. Try again, or continue in Chatly."}`;
  else if (!text) body = "_Asking Chatly…_";
  else body = text;

  const markdown = `${quote(question)}\n\n${body}`;

  return (
    <Detail
      isLoading={isBusy}
      markdown={markdown}
      actions={
        <ActionPanel>
          {text ? (
            <>
              <Action.CopyToClipboard title="Copy Answer" content={text} />
              <Action.Paste title="Paste Answer" content={text} shortcut={SHORTCUTS.paste} />
            </>
          ) : null}
          {chatLink ? (
            <Action
              title="Continue in Chatly"
              icon={Icon.ArrowRight}
              shortcut={SHORTCUTS.continueInChatly}
              onAction={() => open(chatLink)}
            />
          ) : null}
          <Action
            title="Ask in Quick Ask"
            icon={Icon.Bubble}
            shortcut={SHORTCUTS.quickAsk}
            onAction={() => sendToChatly({ action: RequestAction.QUICK_ASK, prompt: question, submit: false })}
          />
          {phase === "not-installed" ? <DownloadChatlyAction /> : null}
          {answer?.errorCode === AnswerErrorCode.SEND_NOT_ALLOWED ? <OpenDesktopSettingsAction /> : null}
          {phase === "timeout" ? (
            <Action title="Open Chatly" icon={Icon.AppWindow} onAction={() => open(buildOpenLink("/"))} />
          ) : null}
          <CheckStatusAction />
        </ActionPanel>
      }
    />
  );
}
