import { Form, getSelectedFinderItems, LaunchProps } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { sendToChatly } from "./api/dispatch";
import { getPreferences } from "./api/preferences";
import { ChatlyForm } from "./components/chatly-form";
import { SendingView } from "./components/sending-view";
import { RequestAction } from "./lib/plan";

type Props = LaunchProps<{ arguments: { question?: string } }>;

/** Finder isn't available on Windows, and it rejects when Finder isn't frontmost; both mean "no selection". */
const loadFinderSelection = async () => {
  try {
    const items = await getSelectedFinderItems();
    return items.map((item) => item.path);
  } catch {
    return [];
  }
};

export default function Command(props: Props) {
  const { data: files, isLoading } = usePromise(loadFinderSelection);
  const question = (props.arguments?.question ?? "").trim();

  if (isLoading || !files) return <Form isLoading />;

  if (question && files.length > 0) {
    const run = async () => {
      const preferences = getPreferences();
      return sendToChatly({
        action: RequestAction.NEW,
        prompt: question,
        submit: preferences.sendImmediately,
        mode: preferences.defaultMode,
        window: preferences.window,
        files,
      });
    };
    return <SendingView run={run} />;
  }

  return (
    <ChatlyForm
      initialValues={{ prompt: question, files }}
      promptTitle="Question"
      promptPlaceholder="What do you want to know about these files?"
      description={
        files.length > 0 ? undefined : "Select files in Finder before running this command, or pick them below."
      }
    />
  );
}
