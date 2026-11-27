import { Clipboard, showHUD } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { loadLastAnswer } from "./components/last-answer";

export default async function Command() {
  try {
    const text = await loadLastAnswer();
    if (text === null) return;
    await Clipboard.copy(text);
    await showHUD("Copied Chatly's last answer");
  } catch (error) {
    await showFailureToast(error, { title: "Couldn't read Chatly's last answer" });
  }
}
