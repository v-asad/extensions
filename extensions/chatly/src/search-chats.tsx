import { Action, ActionPanel, Icon, List, open } from "@raycast/api";
import { useFrecencySorting } from "@raycast/utils";
import { useState } from "react";
import { getPreferences } from "./api/preferences";
import { AccessEmptyView } from "./components/access-empty-view";
import { CheckStatusAction, OpenDesktopSettingsAction } from "./components/common-actions";
import { getFeatureIcon } from "./components/icons";
import { SHORTCUTS } from "./components/shortcuts";
import { useChatly } from "./hooks/use-chatly";
import { AccessState } from "./lib/access";
import { Capability, IndexChat } from "./lib/contract";
import { formatRelative } from "./lib/format";
import { FEATURE_FILTERS, getFeatureTitle } from "./lib/labels";
import { buildChatLink, buildOpenLink } from "./lib/links";

const ALL = "all";

const byUpdatedAt = (a: IndexChat, b: IndexChat) => b.updatedAt.localeCompare(a.updatedAt);

export default function Command() {
  const { state, accessState, isLoading, revalidate } = useChatly();
  const [feature, setFeature] = useState(ALL);
  const preferences = getPreferences();
  const chats = accessState === AccessState.READY ? (state?.index?.chats ?? []) : [];
  const filtered = feature === ALL ? chats : chats.filter((chat) => chat.feature === feature);
  const { data: sorted, visitItem } = useFrecencySorting(filtered, { namespace: "chats", sortUnvisited: byUpdatedAt });
  const canOpenWindows = (state?.index?.capabilities ?? []).includes(Capability.WINDOWS);
  const featuresInUse = FEATURE_FILTERS.filter((value) => chats.some((chat) => chat.feature === value));

  const openChat = async (chat: IndexChat, window?: "new") => {
    await visitItem(chat);
    await open(buildChatLink(chat.id, window));
  };

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search chats"
      searchBarAccessory={
        <List.Dropdown tooltip="Filter by Feature" storeValue onChange={setFeature}>
          <List.Dropdown.Item value={ALL} title="All Features" />
          {featuresInUse.map((value) => (
            <List.Dropdown.Item key={value} value={value} title={getFeatureTitle(value)} icon={getFeatureIcon(value)} />
          ))}
        </List.Dropdown>
      }
    >
      {accessState && sorted.length === 0 ? (
        <AccessEmptyView accessState={accessState} noun="chats" webPath="/history" />
      ) : null}
      {sorted.map((chat) => (
        <List.Item
          key={chat.id}
          title={chat.title || "Untitled chat"}
          subtitle={getFeatureTitle(chat.feature)}
          icon={getFeatureIcon(chat.feature)}
          accessories={[{ text: formatRelative(chat.updatedAt), tooltip: new Date(chat.updatedAt).toLocaleString() }]}
          actions={
            <ActionPanel>
              <Action
                title="Open in Chatly"
                icon={Icon.ArrowRight}
                onAction={() => openChat(chat, preferences.window)}
              />
              {canOpenWindows ? (
                <Action
                  title="Open in New Window"
                  icon={Icon.AppWindow}
                  shortcut={SHORTCUTS.openInNewWindow}
                  onAction={() => openChat(chat, "new")}
                />
              ) : null}
              <Action.CopyToClipboard
                title="Copy App Link"
                content={buildChatLink(chat.id)}
                shortcut={SHORTCUTS.copyLink}
              />
              <Action.CreateQuicklink
                title="Create Quicklink"
                quicklink={{ link: buildChatLink(chat.id), name: chat.title || "Chatly chat" }}
                shortcut={SHORTCUTS.createQuicklink}
              />
              <Action.CopyToClipboard title="Copy Title" content={chat.title} shortcut={SHORTCUTS.copy} />
              <Action
                title="Open History in Chatly"
                icon={Icon.Clock}
                shortcut={SHORTCUTS.openPage}
                onAction={() => open(buildOpenLink("/history"))}
              />
              <Action title="Refresh" icon={Icon.ArrowClockwise} shortcut={SHORTCUTS.refresh} onAction={revalidate} />
              <OpenDesktopSettingsAction />
              <CheckStatusAction />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
