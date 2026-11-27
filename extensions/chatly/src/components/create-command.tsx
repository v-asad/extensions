import { LaunchProps } from "@raycast/api";
import { sendToChatly } from "../api/dispatch";
import { getPreferences } from "../api/preferences";
import { Feature } from "../lib/contract";
import { getFeatureOptionFields, normalizeOptions } from "../lib/features";
import { RequestAction } from "../lib/plan";
import { ChatlyForm, ChatlyFormValues } from "./chatly-form";
import { SendingView } from "./sending-view";

export type CreateLaunchProps = LaunchProps<{ arguments: Record<string, string | undefined> }>;

/** One Create command: arguments are the fast path; with no prompt it opens the full form. */
export const CreateCommand = ({ feature, launchProps }: { feature: Feature; launchProps: CreateLaunchProps }) => {
  const args = launchProps.arguments ?? {};
  const prompt = (args.prompt ?? launchProps.fallbackText ?? "").trim();

  if (prompt) {
    const run = async () => {
      const preferences = getPreferences();
      const { options, labels } = normalizeOptions(feature, args, getFeatureOptionFields(feature, null));
      return sendToChatly({
        action: RequestAction.CREATE,
        feature,
        prompt,
        submit: preferences.sendImmediately,
        window: preferences.window,
        options,
        optionLabels: labels,
      });
    };
    return <SendingView run={run} />;
  }

  const initialValues: ChatlyFormValues = { ...args, ...(launchProps.draftValues as ChatlyFormValues | undefined) };
  return <ChatlyForm feature={feature} initialValues={initialValues} enableDrafts />;
};
