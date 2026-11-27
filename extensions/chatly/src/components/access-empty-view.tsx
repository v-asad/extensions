import { ActionPanel, Grid, Icon, List } from "@raycast/api";
import { AccessState } from "../lib/access";
import {
  CheckStatusAction,
  DownloadChatlyAction,
  ExtensionPreferencesAction,
  OpenDesktopSettingsAction,
  OpenWebAppAction,
} from "./common-actions";

interface AccessEmptyViewProps {
  accessState: AccessState;
  /** Plural noun for what the view lists, e.g. "chats". */
  noun: string;
  /** Page on the web app and in the desktop app that shows the same items. */
  webPath: string;
  variant?: "list" | "grid";
}

const getContent = (accessState: AccessState, noun: string) => {
  switch (accessState) {
    case AccessState.NOT_INSTALLED:
      return {
        icon: Icon.Download,
        title: "Chatly isn't installed",
        description: `Install the Chatly desktop app to see your ${noun} here.`,
      };
    case AccessState.NO_INDEX:
      return {
        icon: Icon.ArrowClockwise,
        title: "Update and open Chatly",
        description: `Your ${noun} show up here once a recent Chatly desktop app has been opened and “Let launcher apps see my recent chats” is on in Settings > Preferences > Desktop app.`,
      };
    case AccessState.SIGNED_OUT:
      return {
        icon: Icon.Person,
        title: "Sign in to Chatly",
        description: `Sign in to the Chatly desktop app to see your ${noun} here.`,
      };
    case AccessState.ACCESS_OFF:
      return {
        icon: Icon.Lock,
        title: "Let Raycast see your recent chats",
        description: `In Chatly, open Settings > Preferences > Desktop app and turn on “Let launcher apps see my recent chats”. Chatly then shares titles of your ${noun} with launchers, never message text.`,
      };
    case AccessState.READY:
      return { icon: Icon.Tray, title: `No ${noun} yet`, description: `Your ${noun} from Chatly will show up here.` };
  }
};

/** Explains why a list is empty and offers the fix, so a command never shows a blank view. */
export const AccessEmptyView = ({ accessState, noun, webPath, variant = "list" }: AccessEmptyViewProps) => {
  const content = getContent(accessState, noun);
  const actions = (
    <ActionPanel>
      {accessState === AccessState.NOT_INSTALLED ? (
        <>
          <DownloadChatlyAction />
          <OpenWebAppAction path={webPath} />
          <ExtensionPreferencesAction />
        </>
      ) : (
        <>
          <OpenDesktopSettingsAction />
          <OpenWebAppAction path={webPath} />
          <CheckStatusAction />
        </>
      )}
    </ActionPanel>
  );
  if (variant === "grid") return <Grid.EmptyView {...content} actions={actions} />;
  return <List.EmptyView {...content} actions={actions} />;
};
