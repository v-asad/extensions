import { Action, ActionPanel, Icon, List, open } from "@raycast/api";
import { showFailureToast, useFrecencySorting } from "@raycast/utils";
import { sendToChatly } from "./api/dispatch";
import { getPreferences } from "./api/preferences";
import { AccessEmptyView } from "./components/access-empty-view";
import { ChatlyForm } from "./components/chatly-form";
import { CheckStatusAction } from "./components/common-actions";
import { SHORTCUTS } from "./components/shortcuts";
import { useChatly } from "./hooks/use-chatly";
import { AccessState } from "./lib/access";
import { IndexPrompt } from "./lib/contract";
import { buildNewLink, buildOpenLink } from "./lib/links";
import { RequestAction } from "./lib/plan";

export default function Command() {
  const { state, accessState, isLoading } = useChatly();
  const preferences = getPreferences();
  const prompts = accessState === AccessState.READY ? (state?.index?.prompts ?? []) : [];
  const { data: sorted, visitItem } = useFrecencySorting(prompts, { namespace: "library-prompts" });

  const run = async (prompt: IndexPrompt, submit: boolean) => {
    await visitItem(prompt);
    try {
      await sendToChatly(
        {
          action: RequestAction.NEW,
          prompt: prompt.prompt,
          submit,
          mode: preferences.defaultMode,
          window: preferences.window,
        },
        state ?? undefined,
      );
    } catch (error) {
      await showFailureToast(error, { title: "Couldn't reach Chatly" });
    }
  };

  return (
    <List isLoading={isLoading} isShowingDetail={sorted.length > 0} searchBarPlaceholder="Search saved prompts">
      {accessState && sorted.length === 0 ? (
        <AccessEmptyView accessState={accessState} noun="saved prompts" webPath="/prompt-library" />
      ) : null}
      {sorted.map((prompt) => (
        <List.Item
          key={prompt.id}
          title={prompt.title}
          icon={Icon.Text}
          detail={<List.Item.Detail markdown={prompt.prompt} />}
          actions={
            <ActionPanel>
              <Action
                title={preferences.sendImmediately ? "Send to Chatly" : "Open in Chatly"}
                icon={Icon.Airplane}
                onAction={() => run(prompt, preferences.sendImmediately)}
              />
              <Action.Push
                title="Edit Before Sending"
                icon={Icon.Pencil}
                shortcut={SHORTCUTS.edit}
                target={<ChatlyForm initialValues={{ prompt: prompt.prompt }} navigationTitle={prompt.title} />}
              />
              <Action
                title={preferences.sendImmediately ? "Open in Chatly Without Sending" : "Send to Chatly"}
                icon={Icon.Pencil}
                shortcut={SHORTCUTS.alternateSend}
                onAction={() => run(prompt, !preferences.sendImmediately)}
              />
              <Action.CopyToClipboard title="Copy Prompt" content={prompt.prompt} shortcut={SHORTCUTS.copy} />
              <Action.CreateSnippet
                title="Create Snippet"
                snippet={{ name: prompt.title, text: prompt.prompt }}
                shortcut={SHORTCUTS.createSnippet}
              />
              <Action.CreateQuicklink
                title="Create Quicklink"
                quicklink={{ name: prompt.title, link: buildNewLink({ prompt: prompt.prompt, submit: true }) }}
                shortcut={SHORTCUTS.createQuicklink}
              />
              <Action
                title="Open Prompt Library in Chatly"
                icon={Icon.Book}
                shortcut={SHORTCUTS.openPage}
                onAction={() => open(buildOpenLink("/prompt-library"))}
              />
              <CheckStatusAction />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
