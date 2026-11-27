import { Action, ActionPanel, Clipboard, Form, getSelectedText, Icon, LaunchProps } from "@raycast/api";
import { showFailureToast, usePromise } from "@raycast/utils";
import { useState } from "react";
import { fileURLToPath } from "node:url";
import { sendToChatly } from "../api/dispatch";
import { getPreferences } from "../api/preferences";
import { isMode } from "../lib/contract";
import { getModeChoices } from "../lib/features";
import { buildInstructionPrompt, Instruction, INSTRUCTION_TITLES, isInstruction } from "../lib/instructions";
import { ChatlyRequest, RequestAction } from "../lib/plan";
import { useChatly } from "../hooks/use-chatly";
import { CheckStatusAction } from "./common-actions";
import { SendingView } from "./sending-view";
import { SHORTCUTS } from "./shortcuts";

export type InstructionLaunchProps = LaunchProps<{ arguments: { instruction?: string; details?: string } }>;

export enum InstructionSource {
  SELECTION = "selection",
  CLIPBOARD = "clipboard",
}

interface SourceContent {
  text: string;
  files: string[];
}

const toPath = (file: string) => (file.startsWith("file://") ? fileURLToPath(file) : file);

const loadSource = async (source: InstructionSource): Promise<SourceContent> => {
  if (source === InstructionSource.SELECTION) {
    try {
      return { text: await getSelectedText(), files: [] };
    } catch {
      return { text: "", files: [] };
    }
  }
  const content = await Clipboard.read();
  if (content.file) return { text: "", files: [toPath(content.file)] };
  return { text: content.text ?? "", files: [] };
};

interface InstructionFormValues {
  instruction: string;
  details: string;
  text: string;
  mode: string;
  files: string[];
}

const buildRequest = (values: InstructionFormValues, submit: boolean): ChatlyRequest => {
  const preferences = getPreferences();
  const instruction = isInstruction(values.instruction) ? values.instruction : Instruction.CUSTOM;
  return {
    action: RequestAction.NEW,
    prompt: buildInstructionPrompt({ instruction, details: values.details, text: values.text }),
    submit,
    mode: isMode(values.mode) ? values.mode : preferences.defaultMode,
    window: preferences.window,
    files: values.files,
  };
};

const SOURCE_LABELS: Record<InstructionSource, { empty: string; title: string }> = {
  [InstructionSource.SELECTION]: {
    empty: "No text was selected in the front app. Type or paste the text below.",
    title: "Selected Text",
  },
  [InstructionSource.CLIPBOARD]: {
    empty: "The clipboard is empty. Type or paste the text below.",
    title: "Clipboard",
  },
};

/** Ask About Selection and Ask About Clipboard: the source text plus an instruction, sent as a new chat. */
export const InstructionCommand = ({
  source,
  launchProps,
}: {
  source: InstructionSource;
  launchProps: InstructionLaunchProps;
}) => {
  const { data, isLoading } = usePromise(loadSource, [source]);
  const { state } = useChatly();
  const [textError, setTextError] = useState<string | undefined>();
  const preferences = getPreferences();
  const argInstruction = launchProps.arguments?.instruction;
  const argDetails = launchProps.arguments?.details ?? "";
  const labels = SOURCE_LABELS[source];

  if (isLoading || !data) return <Form isLoading />;

  const hasContent = data.text.trim().length > 0 || data.files.length > 0;
  if (isInstruction(argInstruction) && hasContent) {
    const run = () =>
      sendToChatly(
        buildRequest(
          { instruction: argInstruction, details: argDetails, text: data.text, mode: "", files: data.files },
          preferences.sendImmediately,
        ),
      );
    return <SendingView run={run} />;
  }

  const submit = async (values: InstructionFormValues, submitNow: boolean) => {
    if (!values.text.trim() && values.files.length === 0) {
      setTextError("Add some text");
      return;
    }
    try {
      await sendToChatly(buildRequest(values, submitNow), state ?? undefined);
    } catch (error) {
      await showFailureToast(error, { title: "Couldn't reach Chatly" });
    }
  };

  const primarySends = preferences.sendImmediately;
  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={primarySends ? "Send to Chatly" : "Open in Chatly Without Sending"}
            icon={primarySends ? Icon.Airplane : Icon.Pencil}
            onSubmit={(values: InstructionFormValues) => submit(values, primarySends)}
          />
          <Action.SubmitForm
            title={primarySends ? "Open in Chatly Without Sending" : "Send to Chatly"}
            icon={primarySends ? Icon.Pencil : Icon.Airplane}
            shortcut={SHORTCUTS.alternateSend}
            onSubmit={(values: InstructionFormValues) => submit(values, !primarySends)}
          />
          <CheckStatusAction />
        </ActionPanel>
      }
    >
      {hasContent ? null : <Form.Description text={labels.empty} />}
      <Form.Dropdown
        id="instruction"
        title="Instruction"
        defaultValue={isInstruction(argInstruction) ? argInstruction : Instruction.SUMMARIZE}
      >
        {Object.values(Instruction).map((instruction) => (
          <Form.Dropdown.Item key={instruction} value={instruction} title={INSTRUCTION_TITLES[instruction]} />
        ))}
      </Form.Dropdown>
      <Form.TextField
        id="details"
        title="Details"
        placeholder="Language, tone or your question"
        defaultValue={argDetails}
      />
      <Form.TextArea
        id="text"
        title={labels.title}
        placeholder="Text to work with"
        defaultValue={data.text}
        error={textError}
        onChange={() => setTextError(undefined)}
      />
      <Form.Dropdown id="mode" title="Mode" defaultValue={preferences.defaultMode ?? ""}>
        <Form.Dropdown.Item value="" title="Chatly's Default" />
        {getModeChoices(state?.index ?? null).map((choice) => (
          <Form.Dropdown.Item key={choice.value} value={choice.value} title={choice.title} />
        ))}
      </Form.Dropdown>
      <Form.FilePicker
        id="files"
        title="Files"
        allowMultipleSelection
        canChooseDirectories={false}
        defaultValue={data.files}
      />
    </Form>
  );
};
