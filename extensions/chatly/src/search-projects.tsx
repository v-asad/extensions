import { Action, ActionPanel, Icon, List, open } from "@raycast/api";
import { getPreferences } from "./api/preferences";
import { AccessEmptyView } from "./components/access-empty-view";
import { ChatlyForm } from "./components/chatly-form";
import { CheckStatusAction } from "./components/common-actions";
import { SHORTCUTS } from "./components/shortcuts";
import { useChatly } from "./hooks/use-chatly";
import { AccessState } from "./lib/access";
import { Capability } from "./lib/contract";
import { formatRelative } from "./lib/format";
import { buildOpenLink, buildProjectLink } from "./lib/links";

export default function Command() {
  const { state, accessState, isLoading, revalidate } = useChatly();
  const preferences = getPreferences();
  const capabilities = state?.index?.capabilities ?? [];
  const canOpenProjects = capabilities.includes(Capability.PROJECT_LINKS);
  const canOpenWindows = capabilities.includes(Capability.WINDOWS);
  const projects = accessState === AccessState.READY ? (state?.index?.projects ?? []) : [];

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search projects">
      {accessState && projects.length === 0 ? (
        <AccessEmptyView accessState={accessState} noun="projects" webPath="/history" />
      ) : null}
      {projects.map((project) => {
        const link = canOpenProjects ? buildProjectLink(project.id, preferences.window) : buildOpenLink("/history");
        return (
          <List.Item
            key={project.id}
            title={project.title || "Untitled project"}
            icon={Icon.Folder}
            accessories={[
              { text: `${project.chatCount} chat${project.chatCount === 1 ? "" : "s"}` },
              { text: formatRelative(project.updatedAt), tooltip: new Date(project.updatedAt).toLocaleString() },
            ]}
            actions={
              <ActionPanel>
                <Action title="Open in Chatly" icon={Icon.ArrowRight} onAction={() => open(link)} />
                <Action.Push
                  title="Start Chat in Project"
                  icon={Icon.Plus}
                  shortcut={SHORTCUTS.startChat}
                  target={
                    <ChatlyForm
                      initialValues={{ projectId: project.id }}
                      navigationTitle={project.title}
                      promptTitle="Prompt"
                    />
                  }
                />
                {canOpenProjects && canOpenWindows ? (
                  <Action
                    title="Open in New Window"
                    icon={Icon.AppWindow}
                    shortcut={SHORTCUTS.openInNewWindow}
                    onAction={() => open(buildProjectLink(project.id, "new"))}
                  />
                ) : null}
                {canOpenProjects ? (
                  <>
                    <Action.CopyToClipboard
                      title="Copy App Link"
                      content={buildProjectLink(project.id)}
                      shortcut={SHORTCUTS.copyLink}
                    />
                    <Action.CreateQuicklink
                      title="Create Quicklink"
                      quicklink={{ link: buildProjectLink(project.id), name: project.title || "Chatly project" }}
                      shortcut={SHORTCUTS.createQuicklink}
                    />
                  </>
                ) : null}
                <Action title="Refresh" icon={Icon.ArrowClockwise} shortcut={SHORTCUTS.refresh} onAction={revalidate} />
                <CheckStatusAction />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}
