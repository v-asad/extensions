import { Action, ActionPanel, Detail, Icon, LaunchProps, open } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useEffect, useRef, useState } from "react";
import { sendToChatly } from "./api/dispatch";
import { startInlineAsk } from "./api/inline-ask";
import { getPreferences } from "./api/preferences";
import { Answer, AnswerErrorCode, isMode } from "./lib/contract";
import { buildInlineAnswerMarkdown, InlinePhase } from "./lib/inline-answer";
import { buildChatLink, buildOpenLink } from "./lib/links";
import { RequestAction } from "./lib/plan";
import { CheckStatusAction, DownloadChatlyAction, OpenDesktopSettingsAction } from "./components/common-actions";
import { SHORTCUTS } from "./components/shortcuts";

type Props = LaunchProps<{ arguments: { question: string; mode?: string } }>;

export default function Command(props: Props) {
  const question = (props.arguments?.question || props.fallbackText || "").trim();
  const modeArgument = props.arguments?.mode;
  const [phase, setPhase] = useState<InlinePhase>("starting");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const hasStarted = useRef(false);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    const preferences = getPreferences();
    const mode = isMode(modeArgument) ? modeArgument : preferences.defaultMode;

    const start = async () => {
      stop.current = await startInlineAsk({ question, mode, onPhase: setPhase, onAnswer: setAnswer });
    };

    start().catch(async (error) => {
      setPhase("error");
      await showFailureToast(error, { title: "Couldn't reach Chatly" });
    });
    return () => stop.current?.();
  }, []);

  const text = answer?.text ?? "";
  const isBusy = phase === "starting" || phase === "waiting" || phase === "streaming";
  const chatLink = answer?.chatId ? buildChatLink(answer.chatId, getPreferences().window) : null;

  const markdown = buildInlineAnswerMarkdown({ question, phase, answer });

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
          {phase === "timeout" || answer?.errorCode === AnswerErrorCode.LIMIT_REACHED ? (
            <Action title="Open Chatly" icon={Icon.AppWindow} onAction={() => open(buildOpenLink("/"))} />
          ) : null}
          <CheckStatusAction />
        </ActionPanel>
      }
    />
  );
}
