import { Action, ActionPanel, Icon, List, open } from "@raycast/api";
import { useFrecencySorting } from "@raycast/utils";
import { AccessEmptyView } from "./components/access-empty-view";
import { ChatlyForm } from "./components/chatly-form";
import { CheckStatusAction } from "./components/common-actions";
import { SHORTCUTS } from "./components/shortcuts";
import { useChatly } from "./hooks/use-chatly";
import { AccessState } from "./lib/access";
import { Feature } from "./lib/contract";
import { buildOpenLink } from "./lib/links";

export default function Command() {
  const { state, accessState, isLoading } = useChatly();
  const skills = accessState === AccessState.READY ? (state?.index?.skills ?? []) : [];
  const { data: sorted, visitItem } = useFrecencySorting(skills, { namespace: "skills" });

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search skills">
      {accessState && sorted.length === 0 ? (
        <AccessEmptyView accessState={accessState} noun="skills" webPath="/skills" />
      ) : null}
      {sorted.map((skill) => (
        <List.Item
          key={skill.id}
          title={skill.name}
          subtitle={skill.description}
          icon={Icon.Stars}
          actions={
            <ActionPanel>
              <Action.Push
                title="Run Skill"
                icon={Icon.Play}
                onPush={() => visitItem(skill)}
                target={
                  <ChatlyForm
                    feature={Feature.AGENT}
                    skill={{ id: skill.id, name: skill.name }}
                    promptTitle="Input"
                    promptPlaceholder={skill.description || "What should the skill work on?"}
                    navigationTitle={skill.name}
                  />
                }
              />
              <Action
                title="Open Skills in Chatly"
                icon={Icon.Stars}
                shortcut={SHORTCUTS.openPage}
                onAction={() => open(buildOpenLink("/skills"))}
              />
              <CheckStatusAction />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
