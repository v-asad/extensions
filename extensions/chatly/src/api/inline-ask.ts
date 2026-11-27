import { randomUUID } from "node:crypto";
import { Answer, AnswerStatus, Capability, InboxAction, Mode, SCHEMA_VERSION, SOURCE } from "../lib/contract";
import { InlinePhase } from "../lib/inline-answer";
import { buildInboxLink } from "../lib/links";
import { RequestAction } from "../lib/plan";
import { deleteAnswer, readAnswer } from "./answers";
import { loadChatlyState } from "./chatly";
import { checkHasCapability, openInBackground, sendToChatly, writeInboxRequest } from "./dispatch";

const POLL_INTERVAL_MS = 400;
/** How long to wait for the app to pick the request up before suggesting it isn't running or is too old. */
const PICKUP_TIMEOUT_MS = 20_000;
const STALL_TIMEOUT_MS = 120_000;

interface InlineAskParams {
  question: string;
  mode?: Mode;
  onPhase: (phase: InlinePhase) => void;
  onAnswer: (answer: Answer) => void;
}

/**
 * Asks Chatly in the background and follows `answers/<id>.json` until it is done, fails or stalls.
 * Older apps without inline answers get the question in Quick Ask instead. Returns a stop function.
 */
export const startInlineAsk = async ({ question, mode, onPhase, onAnswer }: InlineAskParams) => {
  const state = await loadChatlyState();
  if (!state.app || !checkHasCapability(state, Capability.INLINE_ANSWERS)) {
    const isSent = await sendToChatly({ action: RequestAction.QUICK_ASK, prompt: question, submit: false }, state);
    if (!isSent) onPhase("not-installed");
    return () => undefined;
  }
  const answerId = randomUUID();
  const request = await writeInboxRequest({
    schemaVersion: SCHEMA_VERSION,
    source: SOURCE,
    action: InboxAction.ASK_INLINE,
    prompt: question,
    submit: true,
    mode,
    answerId,
  });
  await openInBackground(buildInboxLink(request.id));
  onPhase("waiting");

  const startedAt = Date.now();
  let lastChange = Date.now();
  let lastText = "";
  const timer = setInterval(async () => {
    const current = await readAnswer(answerId);
    const now = Date.now();
    if (!current) {
      if (now - startedAt > PICKUP_TIMEOUT_MS) {
        clearInterval(timer);
        onPhase("timeout");
      }
      return;
    }
    if (current.text !== lastText) {
      lastText = current.text;
      lastChange = now;
    }
    onAnswer(current);
    if (current.status === AnswerStatus.DONE || current.status === AnswerStatus.ERROR) {
      clearInterval(timer);
      onPhase(current.status === AnswerStatus.DONE ? "done" : "error");
      await deleteAnswer(answerId);
      return;
    }
    if (current.status === AnswerStatus.STREAMING) onPhase("streaming");
    if (now - lastChange > STALL_TIMEOUT_MS) {
      clearInterval(timer);
      onPhase("timeout");
    }
  }, POLL_INTERVAL_MS);
  return () => clearInterval(timer);
};
