import { Action, ActionPanel, Form, Icon, showToast, Toast } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useState } from "react";
import { sendToChatly } from "../api/dispatch";
import { getPreferences } from "../api/preferences";
import { Capability, Feature, isMode } from "../lib/contract";
import { FEATURES, getFeatureOptionFields, getModeChoices, normalizeOptions } from "../lib/features";
import { ChatlyRequest, RequestAction } from "../lib/plan";
import { useChatly } from "../hooks/use-chatly";
import { CheckStatusAction, ExtensionPreferencesAction } from "./common-actions";
import { SHORTCUTS } from "./shortcuts";

export type ChatlyFormValues = Record<string, string | string[] | undefined> & {
  prompt?: string;
  mode?: string;
  projectId?: string;
  files?: string[];
};

interface ChatlyFormProps {
  /** Omitted for a plain new chat. */
  feature?: Feature;
  skill?: { id: string; name: string };
  initialValues?: ChatlyFormValues;
  promptTitle?: string;
  promptPlaceholder?: string;
  /** Explains where the prompt came from, e.g. the selected text. */
  description?: string;
  /** Top-level commands keep drafts; pushed forms can't. */
  enableDrafts?: boolean;
  navigationTitle?: string;
}

const asString = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export const ChatlyForm = ({
  feature,
  skill,
  initialValues = {},
  promptTitle,
  promptPlaceholder,
  description,
  enableDrafts = false,
  navigationTitle,
}: ChatlyFormProps) => {
  const { state, isLoading } = useChatly();
  const [promptError, setPromptError] = useState<string | undefined>();
  const preferences = getPreferences();
  const index = state?.index ?? null;
  const info = feature ? FEATURES[feature] : FEATURES[Feature.AGENT];
  const isAgent = !feature || feature === Feature.AGENT;
  const optionFields = feature ? getFeatureOptionFields(feature, index) : [];
  const modeChoices = getModeChoices(index);
  const capabilities = new Set(index?.capabilities ?? []);
  const projects = isAgent && capabilities.has(Capability.PROJECT_LINKS) ? (index?.projects ?? []) : [];
  const acceptsFiles = info.acceptsFiles;
  const filesNote = capabilities.has(Capability.INBOX)
    ? undefined
    : "This Chatly version opens files in a new chat and puts your prompt on the clipboard.";

  const submit = async (values: ChatlyFormValues, shouldSend: boolean) => {
    const prompt = asString(values.prompt)?.trim() ?? "";
    const files = Array.isArray(values.files) ? values.files : [];
    if (!prompt && files.length === 0 && !skill) {
      setPromptError("Add a prompt");
      return;
    }
    const { options, labels } = feature
      ? normalizeOptions(
          feature,
          Object.fromEntries(Object.entries(values).map(([key, value]) => [key, asString(value)])),
          optionFields,
        )
      : { options: {}, labels: [] };
    const modeValue = asString(values.mode);
    const request: ChatlyRequest = {
      action: (feature && feature !== Feature.AGENT) || skill ? RequestAction.CREATE : RequestAction.NEW,
      feature: skill ? Feature.AGENT : feature,
      prompt,
      submit: shouldSend,
      mode: isAgent ? (isMode(modeValue) ? modeValue : preferences.defaultMode) : undefined,
      window: preferences.window,
      projectId: asString(values.projectId) || undefined,
      skill,
      options,
      optionLabels: labels,
      files,
    };
    const toast = await showToast({ style: Toast.Style.Animated, title: "Opening Chatly…" });
    try {
      await sendToChatly(request, state ?? undefined);
      await toast.hide();
    } catch (error) {
      await toast.hide();
      await showFailureToast(error, { title: "Couldn't reach Chatly" });
    }
  };

  const sendTitle = "Send to Chatly";
  const prefillTitle = "Open in Chatly Without Sending";
  const primarySends = preferences.sendImmediately;

  return (
    <Form
      isLoading={isLoading}
      enableDrafts={enableDrafts}
      navigationTitle={navigationTitle}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={primarySends ? sendTitle : prefillTitle}
            icon={primarySends ? Icon.Airplane : Icon.Pencil}
            onSubmit={(values: ChatlyFormValues) => submit(values, primarySends)}
          />
          <Action.SubmitForm
            title={primarySends ? prefillTitle : sendTitle}
            icon={primarySends ? Icon.Pencil : Icon.Airplane}
            shortcut={SHORTCUTS.alternateSend}
            onSubmit={(values: ChatlyFormValues) => submit(values, !primarySends)}
          />
          <CheckStatusAction />
          <ExtensionPreferencesAction />
        </ActionPanel>
      }
    >
      {description ? <Form.Description text={description} /> : null}
      {skill ? <Form.Description title="Skill" text={skill.name} /> : null}
      <Form.TextArea
        id="prompt"
        title={promptTitle ?? info.promptTitle}
        placeholder={promptPlaceholder ?? info.promptPlaceholder}
        defaultValue={asString(initialValues.prompt)}
        error={promptError}
        onChange={() => setPromptError(undefined)}
        autoFocus
      />
      {optionFields.map((field) => (
        <Form.Dropdown
          key={field.key}
          id={field.key}
          title={field.title}
          info={field.info}
          defaultValue={asString(initialValues[field.key]) ?? ""}
        >
          <Form.Dropdown.Item value="" title="Chatly's Default" />
          {field.choices.map((choice) => (
            <Form.Dropdown.Item key={choice.value} value={choice.value} title={choice.title} />
          ))}
        </Form.Dropdown>
      ))}
      {isAgent ? (
        <Form.Dropdown
          id="mode"
          title="Mode"
          defaultValue={asString(initialValues.mode) ?? preferences.defaultMode ?? ""}
        >
          <Form.Dropdown.Item value="" title="Chatly's Default" />
          {modeChoices.map((choice) => (
            <Form.Dropdown.Item key={choice.value} value={choice.value} title={choice.title} />
          ))}
        </Form.Dropdown>
      ) : null}
      {projects.length > 0 ? (
        <Form.Dropdown id="projectId" title="Project" defaultValue={asString(initialValues.projectId) ?? ""}>
          <Form.Dropdown.Item value="" title="No Project" />
          {projects.map((project) => (
            <Form.Dropdown.Item key={project.id} value={project.id} title={project.title} />
          ))}
        </Form.Dropdown>
      ) : null}
      {acceptsFiles ? (
        <Form.FilePicker
          id="files"
          title="Files"
          allowMultipleSelection
          canChooseDirectories={false}
          defaultValue={Array.isArray(initialValues.files) ? initialValues.files : undefined}
          info={filesNote}
        />
      ) : null}
    </Form>
  );
};
