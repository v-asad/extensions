import { Clipboard } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { loadLastAnswer } from "./components/last-answer";

export default async function Command() {
  try {
    const text = await loadLastAnswer();
    if (text === null) return;
    await Clipboard.paste(text);
  } catch (error) {
    await showFailureToast(error, { title: "Couldn't read Chatly's last answer" });
  }
}
