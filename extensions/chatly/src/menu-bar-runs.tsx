import { Color, Icon, launchCommand, LaunchType, MenuBarExtra, open, openCommandPreferences } from "@raycast/api";
import { useChatly } from "./hooks/use-chatly";
import { AccessState } from "./lib/access";
import { IndexRun } from "./lib/contract";
import { formatDuration } from "./lib/format";
import { buildChatLink, buildOpenLink } from "./lib/links";
import { groupRuns } from "./lib/runs";
import { RUN_STATUS_ICONS } from "./components/icons";

const MAX_FINISHED = 5;

const RunMenuItem = ({ run }: { run: IndexRun }) => (
  <MenuBarExtra.Item
    title={run.title || "Untitled run"}
    subtitle={formatDuration(run.startedAt, run.finishedAt)}
    icon={RUN_STATUS_ICONS[run.status]}
    onAction={() => open(buildChatLink(run.chatId))}
  />
);

export default function Command() {
  const { state, accessState, isLoading } = useChatly();
  const runs = accessState === AccessState.READY ? (state?.index?.runs ?? []) : [];
  const groups = groupRuns(runs);
  const activeCount = groups.running.length + groups.needsInput.length;
  const title = activeCount > 0 ? String(activeCount) : undefined;
  const icon = {
    source: "menu-bar-icon.png",
    tintColor: groups.needsInput.length > 0 ? Color.Orange : Color.PrimaryText,
  };

  return (
    <MenuBarExtra icon={icon} title={title} tooltip="Chatly runs" isLoading={isLoading}>
      {accessState !== AccessState.READY ? (
        <MenuBarExtra.Section>
          <MenuBarExtra.Item
            title={accessState === AccessState.NOT_INSTALLED ? "Chatly isn't installed" : "Turn On Launcher Access…"}
            icon={Icon.Info}
            onAction={() => launchCommand({ name: "check-status", type: LaunchType.UserInitiated })}
          />
        </MenuBarExtra.Section>
      ) : null}
      {groups.needsInput.length > 0 ? (
        <MenuBarExtra.Section title="Needs Input">
          {groups.needsInput.map((run) => (
            <RunMenuItem key={run.chatId} run={run} />
          ))}
        </MenuBarExtra.Section>
      ) : null}
      {groups.running.length > 0 ? (
        <MenuBarExtra.Section title="Running">
          {groups.running.map((run) => (
            <RunMenuItem key={run.chatId} run={run} />
          ))}
        </MenuBarExtra.Section>
      ) : null}
      {groups.finished.length > 0 ? (
        <MenuBarExtra.Section title="Finished">
          {groups.finished.slice(0, MAX_FINISHED).map((run) => (
            <RunMenuItem key={run.chatId} run={run} />
          ))}
        </MenuBarExtra.Section>
      ) : null}
      {accessState === AccessState.READY && runs.length === 0 ? (
        <MenuBarExtra.Section>
          <MenuBarExtra.Item title="No agent runs in the last day" />
        </MenuBarExtra.Section>
      ) : null}
      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          title="Show All Runs"
          icon={Icon.List}
          onAction={() => launchCommand({ name: "show-runs", type: LaunchType.UserInitiated })}
        />
        <MenuBarExtra.Item title="Open Chatly" icon={Icon.AppWindow} onAction={() => open(buildOpenLink("/"))} />
        <MenuBarExtra.Item title="Configure Command" icon={Icon.Gear} onAction={openCommandPreferences} />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
