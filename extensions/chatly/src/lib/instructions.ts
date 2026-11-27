export enum Instruction {
  SUMMARIZE = "summarize",
  EXPLAIN = "explain",
  TRANSLATE = "translate",
  IMPROVE = "improve",
  REPLY = "reply",
  LIST = "list",
  CUSTOM = "custom",
}

export const INSTRUCTION_TITLES: Record<Instruction, string> = {
  [Instruction.SUMMARIZE]: "Summarize",
  [Instruction.EXPLAIN]: "Explain",
  [Instruction.TRANSLATE]: "Translate",
  [Instruction.IMPROVE]: "Improve Writing",
  [Instruction.REPLY]: "Reply to This",
  [Instruction.LIST]: "Make a List",
  [Instruction.CUSTOM]: "Ask Anything",
};

export const DEFAULT_TRANSLATION_LANGUAGE = "English";

export const isInstruction = (value: unknown): value is Instruction =>
  typeof value === "string" && (Object.values(Instruction) as string[]).includes(value);

const leadFor = (instruction: Instruction, details: string) => {
  switch (instruction) {
    case Instruction.SUMMARIZE:
      return details ? `Summarize the text below. ${details}` : "Summarize the text below in a few bullet points.";
    case Instruction.EXPLAIN:
      return details ? `Explain the text below. ${details}` : "Explain the text below in plain language.";
    case Instruction.TRANSLATE:
      return `Translate the text below into ${details || DEFAULT_TRANSLATION_LANGUAGE}. Keep the formatting.`;
    case Instruction.IMPROVE:
      return details
        ? `Improve the writing of the text below. ${details}`
        : "Improve the writing of the text below: fix grammar, make it clearer, keep the meaning and tone.";
    case Instruction.REPLY:
      return details ? `Write a reply to the message below. ${details}` : "Write a reply to the message below.";
    case Instruction.LIST:
      return details ? `Turn the text below into a list. ${details}` : "Turn the text below into a clear list.";
    case Instruction.CUSTOM:
      return details || "Here is some text:";
  }
};

/** Builds the prompt for Ask About Selection / Clipboard; the source text is fenced off from the instruction. */
export const buildInstructionPrompt = ({
  instruction,
  details = "",
  text,
}: {
  instruction: Instruction;
  details?: string;
  text: string;
}) => {
  const lead = leadFor(instruction, details.trim());
  const body = text.trim();
  return body ? `${lead}\n\n"""\n${body}\n"""` : lead;
};
