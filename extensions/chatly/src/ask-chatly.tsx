import { LaunchProps } from "@raycast/api";
import { sendToChatly } from "./api/dispatch";
import { getPreferences } from "./api/preferences";
import { ChatlyForm, ChatlyFormValues } from "./components/chatly-form";
import { SendingView } from "./components/sending-view";
import { isMode } from "./lib/contract";
import { RequestAction } from "./lib/plan";

type Props = LaunchProps<{ arguments: { prompt?: string; mode?: string } }>;

export default function Command(props: Props) {
  const prompt = (props.arguments?.prompt || props.fallbackText || "").trim();
  const mode = props.arguments?.mode;

  if (prompt) {
    const run = async () => {
      const preferences = getPreferences();
      return sendToChatly({
        action: RequestAction.NEW,
        prompt,
        submit: preferences.sendImmediately,
        mode: isMode(mode) ? mode : preferences.defaultMode,
        window: preferences.window,
      });
    };
    return <SendingView run={run} />;
  }

  return (
    <ChatlyForm
      initialValues={{ mode, ...(props.draftValues as ChatlyFormValues | undefined) }}
      promptTitle="Question"
      enableDrafts
    />
  );
}
