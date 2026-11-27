import { getPreferenceValues } from "@raycast/api";
import { isMode, Mode } from "../lib/contract";

export const getPreferences = () => {
  const preferences = getPreferenceValues<Preferences>();
  const defaultMode: Mode | undefined = isMode(preferences.defaultMode) ? preferences.defaultMode : undefined;
  return {
    defaultMode,
    sendImmediately: preferences.sendBehavior !== "prefill",
    window: preferences.openInNewWindow ? ("new" as const) : undefined,
    webFallback: preferences.webFallback !== false,
    dataFolder: preferences.dataFolder?.trim() || undefined,
  };
};
