import { Action, ActionPanel, Form, Icon } from "@raycast/api";
import { useState } from "react";

/** Asks for the {argument} value of a preset before running it. */
export const PresetArgumentForm = ({
  title,
  onSubmit,
}: {
  title: string;
  onSubmit: (argument: string) => Promise<void>;
}) => {
  const [error, setError] = useState<string | undefined>();
  return (
    <Form
      navigationTitle={title}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Run Preset"
            icon={Icon.Play}
            onSubmit={async (values: { argument: string }) => {
              if (!values.argument.trim()) {
                setError("Add some input");
                return;
              }
              await onSubmit(values.argument.trim());
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="argument"
        title="Input"
        placeholder="Replaces {argument} in the prompt"
        error={error}
        onChange={() => setError(undefined)}
        autoFocus
      />
    </Form>
  );
};
