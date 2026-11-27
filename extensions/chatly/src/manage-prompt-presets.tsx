import {
  Action,
  ActionPanel,
  Alert,
  Clipboard,
  confirmAlert,
  getSelectedText,
  Icon,
  List,
  showToast,
  Toast,
} from "@raycast/api";
import { showFailureToast, useFrecencySorting, useLocalStorage } from "@raycast/utils";
import { sendToChatly } from "./api/dispatch";
import { getPreferences } from "./api/preferences";
import { CheckStatusAction } from "./components/common-actions";
import { getFeatureIcon } from "./components/icons";
import { PresetArgumentForm } from "./components/preset-argument-form";
import { PresetForm } from "./components/preset-form";
import { SHORTCUTS } from "./components/shortcuts";
import { useChatly } from "./hooks/use-chatly";
import { Capability, Feature } from "./lib/contract";
import { FEATURES } from "./lib/features";
import { RequestAction } from "./lib/plan";
import {
  buildPresetQuicklink,
  DEFAULT_PRESETS,
  fillPlaceholders,
  getPlaceholders,
  Placeholder,
  PromptPreset,
  QUICK_ASK_TARGET,
} from "./lib/presets";

const STORAGE_KEY = "prompt-presets";

const readSelection = async () => {
  try {
    return await getSelectedText();
  } catch {
    return "";
  }
};

export default function Command() {
  const { value: stored, setValue, isLoading } = useLocalStorage<PromptPreset[]>(STORAGE_KEY, DEFAULT_PRESETS);
  const { state } = useChatly();
  const presets = stored ?? [];
  const { data: sorted, visitItem, resetRanking } = useFrecencySorting(presets, { namespace: "presets" });
  const preferences = getPreferences();
  const capabilities = state?.index?.capabilities ?? [];
  const createFeatures = state?.index?.createFeatures ?? [];
  const checkCanCreate = (preset: PromptPreset) =>
    capabilities.includes(Capability.CREATE) && createFeatures.includes(preset.target);

  const savePreset = async (preset: PromptPreset) => {
    const exists = presets.some((item) => item.id === preset.id);
    await setValue(exists ? presets.map((item) => (item.id === preset.id ? preset : item)) : [...presets, preset]);
    await showToast({ style: Toast.Style.Success, title: exists ? "Preset saved" : "Preset added" });
  };

  const deletePreset = async (preset: PromptPreset) => {
    const isConfirmed = await confirmAlert({
      title: `Delete “${preset.title}”?`,
      primaryAction: { title: "Delete", style: Alert.ActionStyle.Destructive },
    });
    if (!isConfirmed) return;
    await resetRanking(preset);
    await setValue(presets.filter((item) => item.id !== preset.id));
  };

  const runPreset = async (preset: PromptPreset, argument = "") => {
    await visitItem(preset);
    const placeholders = getPlaceholders(preset.prompt);
    const selection = placeholders.includes(Placeholder.SELECTION) ? await readSelection() : "";
    const clipboard = placeholders.includes(Placeholder.CLIPBOARD) ? ((await Clipboard.readText()) ?? "") : "";
    const prompt = fillPlaceholders(preset.prompt, {
      [Placeholder.SELECTION]: selection,
      [Placeholder.CLIPBOARD]: clipboard,
      [Placeholder.ARGUMENT]: argument,
    }).trim();
    const isQuickAsk = preset.target === QUICK_ASK_TARGET;
    const feature = isQuickAsk ? undefined : (preset.target as Feature);
    try {
      await sendToChatly(
        {
          action: isQuickAsk
            ? RequestAction.QUICK_ASK
            : feature === Feature.AGENT
              ? RequestAction.NEW
              : RequestAction.CREATE,
          feature,
          prompt,
          submit: preferences.sendImmediately,
          mode: preset.mode ?? preferences.defaultMode,
          window: preferences.window,
        },
        state ?? undefined,
      );
    } catch (error) {
      await showFailureToast(error, { title: "Couldn't reach Chatly" });
    }
  };

  const createAction = (
    <Action.Push
      title="Create Preset"
      icon={Icon.Plus}
      shortcut={SHORTCUTS.new}
      target={<PresetForm onSave={savePreset} />}
    />
  );

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search prompt presets">
      <List.EmptyView
        icon={Icon.Text}
        title="No presets yet"
        description="Save prompts you use often, with {selection}, {clipboard} or {argument} placeholders."
        actions={<ActionPanel>{createAction}</ActionPanel>}
      />
      {sorted.map((preset) => {
        const needsArgument = preset.prompt.includes(Placeholder.ARGUMENT);
        const targetTitle = preset.target === QUICK_ASK_TARGET ? "Quick Ask" : FEATURES[preset.target].title;
        return (
          <List.Item
            key={preset.id}
            title={preset.title}
            subtitle={targetTitle}
            icon={preset.target === QUICK_ASK_TARGET ? getFeatureIcon(Feature.AGENT) : getFeatureIcon(preset.target)}
            accessories={getPlaceholders(preset.prompt).map((placeholder) => ({ tag: placeholder }))}
            actions={
              <ActionPanel>
                {needsArgument ? (
                  <Action.Push
                    title="Run Preset"
                    icon={Icon.Play}
                    target={
                      <PresetArgumentForm title={preset.title} onSubmit={(argument) => runPreset(preset, argument)} />
                    }
                  />
                ) : (
                  <Action title="Run Preset" icon={Icon.Play} onAction={() => runPreset(preset)} />
                )}
                <Action.Push
                  title="Edit Preset"
                  icon={Icon.Pencil}
                  shortcut={SHORTCUTS.edit}
                  target={<PresetForm preset={preset} onSave={savePreset} />}
                />
                {createAction}
                <Action.CreateQuicklink
                  title="Create Quicklink"
                  shortcut={SHORTCUTS.createQuicklink}
                  quicklink={{
                    name: preset.title,
                    link: buildPresetQuicklink(preset, {
                      canCreate: checkCanCreate(preset),
                      submit: preferences.sendImmediately,
                    }),
                  }}
                />
                <Action.CopyToClipboard title="Copy Prompt" content={preset.prompt} shortcut={SHORTCUTS.copy} />
                <Action
                  title="Delete Preset"
                  icon={Icon.Trash}
                  style={Action.Style.Destructive}
                  shortcut={SHORTCUTS.remove}
                  onAction={() => deletePreset(preset)}
                />
                <CheckStatusAction />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}
