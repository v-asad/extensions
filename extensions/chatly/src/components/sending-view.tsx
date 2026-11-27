import { ActionPanel, Detail } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useEffect, useRef, useState } from "react";
import {
  CheckStatusAction,
  DownloadChatlyAction,
  ExtensionPreferencesAction,
  OpenWebAppAction,
} from "./common-actions";

const NOT_INSTALLED_MARKDOWN = `## Chatly isn't installed

This command needs the Chatly desktop app for macOS or Windows. Install it, or turn on **Web Fallback** in the extension preferences to use Chatly on the web instead.`;

/** Shown while a fast-path request (arguments or fallback text) is handed to Chatly; Raycast closes on success. */
export const SendingView = ({ run }: { run: () => Promise<boolean> }) => {
  const [result, setResult] = useState<"pending" | "not-installed" | "failed">("pending");
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    run()
      .then((isDone) => {
        if (!isDone) setResult("not-installed");
      })
      .catch(async (error) => {
        setResult("failed");
        await showFailureToast(error, { title: "Couldn't reach Chatly" });
      });
  }, []);

  const markdown =
    result === "not-installed"
      ? NOT_INSTALLED_MARKDOWN
      : result === "failed"
        ? "## Couldn't reach Chatly\n\nCheck that the Chatly desktop app is installed and up to date."
        : "";
  return (
    <Detail
      isLoading={result === "pending"}
      markdown={markdown}
      actions={
        result === "pending" ? undefined : (
          <ActionPanel>
            <DownloadChatlyAction />
            <OpenWebAppAction />
            <CheckStatusAction />
            <ExtensionPreferencesAction />
          </ActionPanel>
        )
      }
    />
  );
};
