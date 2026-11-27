import { Action, Icon, launchCommand, LaunchType, open, openExtensionPreferences } from "@raycast/api";
import { DOWNLOAD_URL, WEB_APP_URL } from "../lib/features";
import { buildOpenLink } from "../lib/links";
import { SHORTCUTS } from "./shortcuts";

export const DESKTOP_SETTINGS_PATH = "/settings/preferences";

export const OpenDesktopSettingsAction = () => (
  <Action
    title="Open Chatly Desktop Settings"
    icon={Icon.Gear}
    onAction={() => open(buildOpenLink(DESKTOP_SETTINGS_PATH))}
  />
);

export const DownloadChatlyAction = () => (
  <Action.OpenInBrowser title="Download Chatly" icon={Icon.Download} url={DOWNLOAD_URL} />
);

export const OpenWebAppAction = ({ path = "/" }: { path?: string }) => (
  <Action.OpenInBrowser title="Open Chatly on the Web" icon={Icon.Globe} url={`${WEB_APP_URL}${path}`} />
);

export const CheckStatusAction = () => (
  <Action
    title="Check Chatly Status"
    icon={Icon.Heartbeat}
    shortcut={SHORTCUTS.checkStatus}
    onAction={() => launchCommand({ name: "check-status", type: LaunchType.UserInitiated })}
  />
);

export const ExtensionPreferencesAction = () => (
  <Action
    title="Open Extension Preferences"
    icon={Icon.Cog}
    shortcut={SHORTCUTS.editPreferences}
    onAction={openExtensionPreferences}
  />
);
