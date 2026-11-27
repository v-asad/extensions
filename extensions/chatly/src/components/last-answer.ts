import { showHUD } from "@raycast/api";
import { LATEST_ANSWER_ID, readAnswer } from "../api/answers";
import { loadChatlyState } from "../api/chatly";
import { checkHasCapability } from "../api/dispatch";
import { AccessState, getAccessState } from "../lib/access";
import { AnswerStatus, Capability } from "../lib/contract";

/** The latest finished reply, or null after telling the user (with a HUD) why there isn't one. */
export const loadLastAnswer = async () => {
  const state = await loadChatlyState();
  const accessState = getAccessState({ installed: state.app !== null, index: state.index });
  if (accessState === AccessState.NOT_INSTALLED) {
    await showHUD("Chatly isn't installed");
    return null;
  }
  if (!checkHasCapability(state, Capability.LATEST_ANSWER)) {
    await showHUD("Update Chatly to copy its last answer from Raycast");
    return null;
  }
  if (accessState !== AccessState.READY) {
    await showHUD("Turn on “Let launcher apps see my recent chats” in Chatly's settings");
    return null;
  }
  const answer = await readAnswer(LATEST_ANSWER_ID);
  if (!answer || answer.status !== AnswerStatus.DONE || !answer.text.trim()) {
    await showHUD("No answer from Chatly yet");
    return null;
  }
  return answer.text;
};
