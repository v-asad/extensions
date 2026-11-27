import { Action, ActionPanel, Color, Icon, List, open } from "@raycast/api";
import { getPreferences } from "./api/preferences";
import { AccessEmptyView } from "./components/access-empty-view";
import { CheckStatusAction } from "./components/common-actions";
import { RUN_STATUS_ICONS } from "./components/icons";
import { SHORTCUTS } from "./components/shortcuts";
import { useChatly } from "./hooks/use-chatly";
import { AccessState } from "./lib/access";
import { IndexRun } from "./lib/contract";
import { formatDuration, formatRelative } from "./lib/format";
import { getFeatureTitle } from "./lib/labels";
import { buildChatLink } from "./lib/links";
import { groupRuns, RUN_STATUS_TITLES } from "./lib/runs";

const RunItem = ({ run, onRefresh }: { run: IndexRun; onRefresh: () => void }) => {
  const preferences = getPreferences();
  const elapsed = formatDuration(run.startedAt, run.finishedAt);
  const when = run.finishedAt ? formatRelative(run.finishedAt) : `started ${formatRelative(run.startedAt)}`;
  return (
    <List.Item
      title={run.title || "Untitled run"}
      subtitle={getFeatureTitle(run.feature)}
      icon={RUN_STATUS_ICONS[run.status]}
      accessories={[
        { tag: { value: RUN_STATUS_TITLES[run.status], color: Color.SecondaryText } },
        { text: elapsed, icon: Icon.Clock, tooltip: when },
      ]}
      actions={
        <ActionPanel>
          <Action
            title="Open in Chatly"
            icon={Icon.ArrowRight}
            onAction={() => open(buildChatLink(run.chatId, preferences.window))}
          />
          <Action.CopyToClipboard
            title="Copy App Link"
            content={buildChatLink(run.chatId)}
            shortcut={SHORTCUTS.copyLink}
          />
          <Action title="Refresh" icon={Icon.ArrowClockwise} shortcut={SHORTCUTS.refresh} onAction={onRefresh} />
          <CheckStatusAction />
        </ActionPanel>
      }
    />
  );
};

export default function Command() {
  const { state, accessState, isLoading, revalidate } = useChatly();
  const runs = accessState === AccessState.READY ? (state?.index?.runs ?? []) : [];
  const groups = groupRuns(runs);
  const sections: [string, IndexRun[]][] = [
    ["Needs Input", groups.needsInput],
    ["Running", groups.running],
    ["Finished", groups.finished],
  ];

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search runs">
      {accessState && runs.length === 0 ? (
        <AccessEmptyView accessState={accessState} noun="agent runs" webPath="/history" />
      ) : null}
      {sections.map(([title, items]) =>
        items.length > 0 ? (
          <List.Section key={title} title={title} subtitle={String(items.length)}>
            {items.map((run) => (
              <RunItem key={run.chatId} run={run} onRefresh={revalidate} />
            ))}
          </List.Section>
        ) : null,
      )}
    </List>
  );
}
