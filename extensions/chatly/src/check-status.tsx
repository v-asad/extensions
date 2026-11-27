import { Action, ActionPanel, Detail, Icon, open } from "@raycast/api";
import { checkIsAppRunning, getIntegrationsFolder } from "./api/chatly";
import {
  DownloadChatlyAction,
  ExtensionPreferencesAction,
  OpenDesktopSettingsAction,
  OpenWebAppAction,
} from "./components/common-actions";
import { SHORTCUTS } from "./components/shortcuts";
import { useChatly } from "./hooks/use-chatly";
import { buildOpenLink } from "./lib/links";
import { buildStatusMarkdown, StatusInput } from "./lib/status";

export default function Command() {
  const { state, isLoading, revalidate } = useChatly();
  const input: StatusInput = {
    appPath: state?.app?.path ?? null,
    index: state?.index ?? null,
    indexProblem: state?.indexProblem ?? null,
    isRunning: checkIsAppRunning(state?.index ?? null),
    integrationsFolder: getIntegrationsFolder(),
  };
  const markdown = state ? buildStatusMarkdown(input) : "";
  const isInstalled = input.appPath !== null;

  return (
    <Detail
      isLoading={isLoading}
      markdown={markdown}
      actions={
        <ActionPanel>
          {isInstalled ? (
            <>
              <Action title="Open Chatly" icon={Icon.AppWindow} onAction={() => open(buildOpenLink("/"))} />
              <OpenDesktopSettingsAction />
            </>
          ) : (
            <>
              <DownloadChatlyAction />
              <OpenWebAppAction />
            </>
          )}
          <Action title="Check Again" icon={Icon.ArrowClockwise} shortcut={SHORTCUTS.refresh} onAction={revalidate} />
          <Action.CopyToClipboard title="Copy Diagnostics" content={markdown} shortcut={SHORTCUTS.copy} />
          <Action.ShowInFinder title="Show Data Folder" path={input.integrationsFolder} />
          <ExtensionPreferencesAction />
        </ActionPanel>
      }
    />
  );
}
