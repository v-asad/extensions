import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { parseAnswer } from "../lib/contract";
import { getIntegrationsFolder } from "./chatly";

export const LATEST_ANSWER_ID = "latest";

export const getAnswerPath = (answerId: string) => path.join(getIntegrationsFolder(), "answers", `${answerId}.json`);

/** Null while the file doesn't exist yet or is being replaced. */
export const readAnswer = async (answerId: string) => {
  try {
    return parseAnswer(JSON.parse(await readFile(getAnswerPath(answerId), "utf8")));
  } catch {
    return null;
  }
};

export const deleteAnswer = async (answerId: string) => {
  try {
    await unlink(getAnswerPath(answerId));
  } catch {
    // Already gone: the app cleans up old answers itself.
  }
};
