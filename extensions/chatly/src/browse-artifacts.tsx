import { Action, ActionPanel, Grid, Icon, open } from "@raycast/api";
import { useState } from "react";
import { getPreferences } from "./api/preferences";
import { AccessEmptyView } from "./components/access-empty-view";
import { CheckStatusAction } from "./components/common-actions";
import { getArtifactIcon } from "./components/icons";
import { SHORTCUTS } from "./components/shortcuts";
import { useChatly } from "./hooks/use-chatly";
import { AccessState } from "./lib/access";
import { ArtifactType, Capability, IndexArtifact } from "./lib/contract";
import { formatRelative } from "./lib/format";
import { ARTIFACT_TYPE_TITLES } from "./lib/labels";
import { buildArtifactLink, buildChatLink, buildOpenLink } from "./lib/links";

const ALL = "all";

/** Prefers the artifact link; older apps can still open the chat that made it, or the Artifacts page. */
const getArtifactLink = (artifact: IndexArtifact, canOpenArtifacts: boolean, window?: "new") => {
  if (canOpenArtifacts) return buildArtifactLink(artifact.id, window);
  if (artifact.chatId) return buildChatLink(artifact.chatId, window);
  return buildOpenLink("/artifacts");
};

export default function Command() {
  const { state, accessState, isLoading, revalidate } = useChatly();
  const [type, setType] = useState(ALL);
  const preferences = getPreferences();
  const capabilities = state?.index?.capabilities ?? [];
  const canOpenArtifacts = capabilities.includes(Capability.ARTIFACT_LINKS);
  const canOpenWindows = capabilities.includes(Capability.WINDOWS);
  const artifacts = accessState === AccessState.READY ? (state?.index?.artifacts ?? []) : [];
  const filtered = type === ALL ? artifacts : artifacts.filter((artifact) => artifact.type === type);
  const typesInUse = Object.values(ArtifactType).filter((value) =>
    artifacts.some((artifact) => artifact.type === value),
  );

  return (
    <Grid
      isLoading={isLoading}
      columns={4}
      aspectRatio="4/3"
      fit={Grid.Fit.Fill}
      searchBarPlaceholder="Search recent artifacts"
      searchBarAccessory={
        <Grid.Dropdown tooltip="Filter by Type" storeValue onChange={setType}>
          <Grid.Dropdown.Item value={ALL} title="All Types" />
          {typesInUse.map((value) => (
            <Grid.Dropdown.Item
              key={value}
              value={value}
              title={ARTIFACT_TYPE_TITLES[value]}
              icon={getArtifactIcon(value)}
            />
          ))}
        </Grid.Dropdown>
      }
    >
      {accessState && filtered.length === 0 ? (
        <AccessEmptyView accessState={accessState} noun="artifacts" webPath="/artifacts" variant="grid" />
      ) : null}
      {filtered.map((artifact) => (
        <Grid.Item
          key={artifact.id}
          title={artifact.title || "Untitled"}
          subtitle={formatRelative(artifact.createdAt)}
          content={
            artifact.thumbnailUrl
              ? { source: artifact.thumbnailUrl, fallback: getArtifactIcon(artifact.type) }
              : { source: getArtifactIcon(artifact.type) }
          }
          actions={
            <ActionPanel>
              <Action
                title="Open in Chatly"
                icon={Icon.ArrowRight}
                onAction={() => open(getArtifactLink(artifact, canOpenArtifacts, preferences.window))}
              />
              {canOpenWindows ? (
                <Action
                  title="Open in New Window"
                  icon={Icon.AppWindow}
                  shortcut={SHORTCUTS.openInNewWindow}
                  onAction={() => open(getArtifactLink(artifact, canOpenArtifacts, "new"))}
                />
              ) : null}
              {artifact.chatId && canOpenArtifacts ? (
                <Action
                  title="Open Chat"
                  icon={Icon.Bubble}
                  shortcut={SHORTCUTS.startChat}
                  onAction={() => open(buildChatLink(artifact.chatId as string, preferences.window))}
                />
              ) : null}
              <Action.CopyToClipboard
                title="Copy App Link"
                content={getArtifactLink(artifact, canOpenArtifacts)}
                shortcut={SHORTCUTS.copyLink}
              />
              <Action.CreateQuicklink
                title="Create Quicklink"
                quicklink={{
                  link: getArtifactLink(artifact, canOpenArtifacts),
                  name: artifact.title || "Chatly artifact",
                }}
                shortcut={SHORTCUTS.createQuicklink}
              />
              <Action
                title="Show All Artifacts in Chatly"
                icon={Icon.AppWindowGrid3x3}
                shortcut={SHORTCUTS.openPage}
                onAction={() => open(buildOpenLink("/artifacts"))}
              />
              <Action title="Refresh" icon={Icon.ArrowClockwise} shortcut={SHORTCUTS.refresh} onAction={revalidate} />
              <CheckStatusAction />
            </ActionPanel>
          }
        />
      ))}
    </Grid>
  );
}
