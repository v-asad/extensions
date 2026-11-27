import { Feature, Mode } from "./contract";
import { buildCreateLink, buildNewLink, buildQuickAskLink } from "./links";
import { buildFeaturePrompt } from "./plan";

export enum Placeholder {
  SELECTION = "{selection}",
  CLIPBOARD = "{clipboard}",
  ARGUMENT = "{argument}",
}

export const QUICK_ASK_TARGET = "quick-ask";

export type PresetTarget = Feature | typeof QUICK_ASK_TARGET;

export interface PromptPreset {
  id: string;
  title: string;
  prompt: string;
  target: PresetTarget;
  mode?: Mode;
}

export const DEFAULT_PRESETS: PromptPreset[] = [
  {
    id: "default-selection-slides",
    title: "Turn Selection into Slides",
    prompt: "Turn this into 5 slides:\n\n{selection}",
    target: Feature.SLIDES,
  },
  {
    id: "default-clipboard-email",
    title: "Reply to Email on Clipboard",
    prompt: "Write a short, friendly reply to this email. {argument}\n\n{clipboard}",
    target: Feature.AGENT,
  },
  {
    id: "default-research-topic",
    title: "Research a Topic",
    prompt: "Give me a sourced overview of {argument}: key facts, open debates and what to read next.",
    target: Feature.RESEARCH,
  },
];

export const getPlaceholders = (prompt: string) =>
  Object.values(Placeholder).filter((placeholder) => prompt.includes(placeholder));

export const fillPlaceholders = (prompt: string, values: Partial<Record<Placeholder, string>>) =>
  Object.values(Placeholder).reduce(
    (text, placeholder) => text.split(placeholder).join(values[placeholder] ?? ""),
    prompt,
  );

const RAYCAST_PLACEHOLDERS: Record<Placeholder, string> = {
  [Placeholder.SELECTION]: "{selection}",
  [Placeholder.CLIPBOARD]: "{clipboard}",
  [Placeholder.ARGUMENT]: '{argument name="Input"}',
};

/** Marker that survives URL encoding, swapped back for Raycast's dynamic placeholders after the link is built. */
const marker = (index: number) => `RAYCASTPLACEHOLDER${index}X`;

/**
 * A Raycast Quicklink URL for a preset. Placeholders become Raycast's own dynamic placeholders
 * (Raycast fills and encodes them when the quicklink runs); everything else is URL-encoded.
 */
export const buildPresetQuicklink = (
  preset: PromptPreset,
  { canCreate, submit }: { canCreate: boolean; submit: boolean },
) => {
  const placeholders = Object.values(Placeholder);
  const marked = placeholders.reduce(
    (text, placeholder, index) => text.split(placeholder).join(marker(index)),
    preset.prompt,
  );

  let link: string;
  if (preset.target === QUICK_ASK_TARGET) link = buildQuickAskLink(marked);
  else if (preset.target !== Feature.AGENT && canCreate)
    link = buildCreateLink({ feature: preset.target, prompt: marked, submit });
  else {
    const prompt = buildFeaturePrompt({ feature: preset.target, prompt: marked });
    link = buildNewLink({ prompt, submit, mode: preset.mode });
  }
  return placeholders.reduce(
    (url, placeholder, index) => url.split(marker(index)).join(RAYCAST_PLACEHOLDERS[placeholder]),
    link,
  );
};
