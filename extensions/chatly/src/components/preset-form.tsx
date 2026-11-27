import { Action, ActionPanel, Form, Icon, useNavigation } from "@raycast/api";
import { randomUUID } from "node:crypto";
import { useState } from "react";
import { Feature, isFeature, isMode } from "../lib/contract";
import { FEATURES, MODE_TITLES } from "../lib/features";
import { PresetTarget, PromptPreset, QUICK_ASK_TARGET } from "../lib/presets";

interface PresetFormProps {
  preset?: PromptPreset;
  onSave: (preset: PromptPreset) => Promise<void>;
}

interface PresetFormValues {
  title: string;
  prompt: string;
  target: string;
  mode: string;
}

export const PresetForm = ({ preset, onSave }: PresetFormProps) => {
  const { pop } = useNavigation();
  const [titleError, setTitleError] = useState<string | undefined>();
  const [promptError, setPromptError] = useState<string | undefined>();

  const submit = async (values: PresetFormValues) => {
    if (!values.title.trim()) setTitleError("Add a name");
    if (!values.prompt.trim()) setPromptError("Add a prompt");
    if (!values.title.trim() || !values.prompt.trim()) return;
    const target: PresetTarget =
      values.target === QUICK_ASK_TARGET ? QUICK_ASK_TARGET : isFeature(values.target) ? values.target : Feature.AGENT;
    await onSave({
      id: preset?.id ?? randomUUID(),
      title: values.title.trim(),
      prompt: values.prompt,
      target,
      mode: isMode(values.mode) ? values.mode : undefined,
    });
    pop();
  };

  return (
    <Form
      navigationTitle={preset ? "Edit Preset" : "New Preset"}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Preset" icon={Icon.Check} onSubmit={submit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="title"
        title="Name"
        placeholder="Turn Selection into Slides"
        defaultValue={preset?.title}
        error={titleError}
        onChange={() => setTitleError(undefined)}
      />
      <Form.TextArea
        id="prompt"
        title="Prompt"
        placeholder="Turn this into 5 slides: {selection}"
        defaultValue={preset?.prompt}
        error={promptError}
        onChange={() => setPromptError(undefined)}
        info="Placeholders: {selection} is the selected text, {clipboard} the clipboard text, {argument} asks you when you run it."
      />
      <Form.Dropdown id="target" title="Send To" defaultValue={preset?.target ?? Feature.AGENT}>
        <Form.Dropdown.Item value={QUICK_ASK_TARGET} title="Quick Ask" />
        {Object.values(Feature).map((feature) => (
          <Form.Dropdown.Item key={feature} value={feature} title={FEATURES[feature].title} />
        ))}
      </Form.Dropdown>
      <Form.Dropdown id="mode" title="Mode" defaultValue={preset?.mode ?? ""} info="Used for Agent Chat.">
        <Form.Dropdown.Item value="" title="Extension Default" />
        {Object.entries(MODE_TITLES).map(([mode, title]) => (
          <Form.Dropdown.Item key={mode} value={mode} title={title} />
        ))}
      </Form.Dropdown>
    </Form>
  );
};
