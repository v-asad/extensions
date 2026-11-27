import { Feature, IndexOption, IntegrationIndex, Mode } from "./contract";

export const WEB_APP_URL = "https://chatlyai.app";
export const DOWNLOAD_URL = "https://chatlyai.app/download-app";
export const DEFAULT_DASHBOARD = "/agent/chat";

export enum OptionKey {
  COUNT = "count",
  STYLE = "style",
  MODEL = "model",
  ASPECT_RATIO = "aspectRatio",
  DURATION = "duration",
  DOC_TYPE = "docType",
  CHART_TYPE = "chartType",
  DEPTH = "depth",
}

export interface OptionChoice {
  value: string;
  title: string;
}

export interface FeatureOptionField {
  key: OptionKey;
  title: string;
  choices: OptionChoice[];
  /** Options sent as integers in links (`count`, `duration`). */
  isNumeric: boolean;
  /** Explains when the app applies the option. */
  info?: string;
}

export interface FeatureInfo {
  title: string;
  /** Lead used when the app can't start the feature directly and the agent chat gets a prompt instead. */
  lead: string;
  /** The feature's dashboard route, the same in the desktop app and on the web app. */
  dashboard: string;
  promptTitle: string;
  promptPlaceholder: string;
  optionKeys: OptionKey[];
  /** Whether attaching files makes sense in its form. */
  acceptsFiles: boolean;
}

export const FEATURES: Record<Feature, FeatureInfo> = {
  [Feature.AGENT]: {
    title: "Agent Chat",
    lead: "",
    dashboard: "/agent/chat",
    promptTitle: "Prompt",
    promptPlaceholder: "What should Chatly do?",
    optionKeys: [],
    acceptsFiles: true,
  },
  [Feature.IMAGE]: {
    title: "Image",
    lead: "Generate an image",
    dashboard: "/agent/image",
    promptTitle: "Prompt",
    promptPlaceholder: "A lighthouse on a cliff at sunset, watercolor",
    optionKeys: [OptionKey.ASPECT_RATIO, OptionKey.MODEL],
    acceptsFiles: true,
  },
  [Feature.VIDEO]: {
    title: "Video",
    lead: "Generate a video",
    dashboard: "/agent/video",
    promptTitle: "Prompt",
    promptPlaceholder: "A drone shot over a misty forest at dawn",
    optionKeys: [OptionKey.DURATION, OptionKey.ASPECT_RATIO, OptionKey.MODEL],
    acceptsFiles: true,
  },
  [Feature.MUSIC]: {
    title: "Music",
    lead: "Make a music track",
    dashboard: "/agent/music",
    promptTitle: "Prompt",
    promptPlaceholder: "An upbeat track for a product launch video",
    optionKeys: [OptionKey.STYLE, OptionKey.DURATION],
    acceptsFiles: false,
  },
  [Feature.DOCS]: {
    title: "Docs",
    lead: "Write a document",
    dashboard: "/agent/docs",
    promptTitle: "Brief",
    promptPlaceholder: "A one-page proposal for a four-day work week trial",
    optionKeys: [OptionKey.DOC_TYPE],
    acceptsFiles: true,
  },
  [Feature.SLIDES]: {
    title: "Slides",
    lead: "Create a slide presentation",
    dashboard: "/agent/slides",
    promptTitle: "Topic",
    promptPlaceholder: "Q3 update for the design team",
    optionKeys: [OptionKey.COUNT, OptionKey.STYLE],
    acceptsFiles: true,
  },
  [Feature.SHEETS]: {
    title: "Sheets",
    lead: "Build a spreadsheet",
    dashboard: "/agent/sheets",
    promptTitle: "Description",
    promptPlaceholder: "A monthly budget with income, fixed costs and savings",
    optionKeys: [],
    acceptsFiles: true,
  },
  [Feature.GRAPHS]: {
    title: "Charts",
    lead: "Create a chart",
    dashboard: "/agent/graphs",
    promptTitle: "Data or Description",
    promptPlaceholder: "Paste your data or describe the chart",
    optionKeys: [OptionKey.CHART_TYPE],
    acceptsFiles: true,
  },
  [Feature.RESEARCH]: {
    title: "Deep Research",
    lead: "Research this in depth and write a report",
    dashboard: "/agent/research",
    promptTitle: "Question",
    promptPlaceholder: "How are EU AI rules changing for startups in 2027?",
    optionKeys: [OptionKey.DEPTH],
    acceptsFiles: true,
  },
  [Feature.WHITEBOARD]: {
    title: "Whiteboard",
    lead: "Create a whiteboard",
    dashboard: "/agent/whiteboard",
    promptTitle: "Prompt",
    promptPlaceholder: "A user journey map for first-time sign-up",
    optionKeys: [],
    acceptsFiles: false,
  },
  [Feature.SITES]: {
    title: "Sites",
    lead: "Build a website",
    dashboard: "/sites",
    promptTitle: "Description",
    promptPlaceholder: "A landing page for a neighborhood bakery",
    optionKeys: [],
    acceptsFiles: true,
  },
  [Feature.EXPLAINER_VIDEO]: {
    title: "Explainer Video",
    lead: "Make an explainer video",
    dashboard: "/agent/explainer-video",
    promptTitle: "Topic",
    promptPlaceholder: "How compound interest works",
    optionKeys: [OptionKey.ASPECT_RATIO],
    acceptsFiles: true,
  },
  [Feature.RESUME]: {
    title: "Resume",
    lead: "Write a resume",
    dashboard: "/agent/ai-resume-maker",
    promptTitle: "Details",
    promptPlaceholder: "Senior product designer, 8 years, fintech and health",
    optionKeys: [],
    acceptsFiles: true,
  },
  [Feature.CONTRACT]: {
    title: "Contract",
    lead: "Draft a contract",
    dashboard: "/agent/contract",
    promptTitle: "What It Covers",
    promptPlaceholder: "A freelance design agreement, 3 months, monthly invoicing",
    optionKeys: [],
    acceptsFiles: true,
  },
  [Feature.TRIP]: {
    title: "Trip",
    lead: "Plan a trip",
    dashboard: "/agent/trip",
    promptTitle: "Destination and Dates",
    promptPlaceholder: "Lisbon, 5 days in May, food and architecture",
    optionKeys: [],
    acceptsFiles: false,
  },
  [Feature.ADS]: {
    title: "Ad",
    lead: "Create an ad",
    dashboard: "/agent/ai-ads",
    promptTitle: "Product and Message",
    promptPlaceholder: "Noise-cancelling headphones, 'focus anywhere'",
    optionKeys: [OptionKey.ASPECT_RATIO],
    acceptsFiles: true,
  },
};

export const MODE_TITLES: Record<Mode, string> = {
  [Mode.FLASH]: "Flash",
  [Mode.THINKING]: "Thinking",
  [Mode.PRO]: "Pro",
  [Mode.ULTRA]: "Ultra",
};

/** Modes offered before the app shares its list; Chatly no longer offers Thinking. */
const FALLBACK_MODES = [Mode.FLASH, Mode.PRO, Mode.ULTRA];

const choices = (items: [string, string][]): OptionChoice[] => items.map(([value, title]) => ({ value, title }));

const ASPECT_RATIOS = choices([
  ["1:1", "Square 1:1"],
  ["16:9", "Landscape 16:9"],
  ["9:16", "Portrait 9:16"],
  ["4:3", "Landscape 4:3"],
  ["3:4", "Portrait 3:4"],
]);
const VIDEO_ASPECT_RATIOS = ASPECT_RATIOS.slice(0, 3);
const SLIDE_COUNTS = [3, 5, 8, 10, 12];

const toSlideCountChoices = (counts: number[]) =>
  counts.map((count) => ({ value: String(count), title: `${count} slides` }));

/**
 * Built-in option lists, used only while the app's index has no option lists yet (its very first
 * launch). Values must be ones the app accepts and must match the dropdown arguments in package.json.
 * Model ids depend on Chatly's config, so models have no built-in list.
 */
const DEFAULT_OPTIONS: Partial<Record<Feature, Partial<Record<OptionKey, OptionChoice[]>>>> = {
  [Feature.IMAGE]: { [OptionKey.ASPECT_RATIO]: ASPECT_RATIOS },
  [Feature.VIDEO]: {
    [OptionKey.DURATION]: choices([
      ["5", "5 seconds"],
      ["10", "10 seconds"],
    ]),
    [OptionKey.ASPECT_RATIO]: VIDEO_ASPECT_RATIOS,
  },
  [Feature.MUSIC]: {
    [OptionKey.STYLE]: choices([
      ["upbeat-pop", "Upbeat Pop"],
      ["cinematic-ambient", "Cinematic Ambient"],
      ["relaxing-ambient", "Relaxing Ambient"],
      ["dark-cinematic", "Dark Cinematic"],
      ["emotional-piano", "Emotional Piano"],
      ["high-energy-house", "High-Energy House"],
    ]),
  },
  [Feature.DOCS]: {
    [OptionKey.DOC_TYPE]: choices([
      ["markdown", "Plain"],
      ["canvas", "Studio"],
    ]),
  },
  [Feature.SLIDES]: { [OptionKey.COUNT]: toSlideCountChoices(SLIDE_COUNTS) },
  [Feature.RESEARCH]: {
    [OptionKey.DEPTH]: choices([
      ["standard", "Standard"],
      ["deep", "Deep"],
      ["ultradeep", "Ultra Deep"],
    ]),
  },
  [Feature.EXPLAINER_VIDEO]: { [OptionKey.ASPECT_RATIO]: VIDEO_ASPECT_RATIOS },
};

const OPTION_TITLES: Record<OptionKey, string> = {
  [OptionKey.COUNT]: "Slides",
  [OptionKey.STYLE]: "Style",
  [OptionKey.MODEL]: "Model",
  [OptionKey.ASPECT_RATIO]: "Aspect Ratio",
  [OptionKey.DURATION]: "Duration",
  [OptionKey.DOC_TYPE]: "Type",
  [OptionKey.CHART_TYPE]: "Chart Type",
  [OptionKey.DEPTH]: "Depth",
};

/** Shown under options the app applies only in some cases. */
const OPTION_INFO: Partial<Record<Feature, Partial<Record<OptionKey, string>>>> = {
  [Feature.MUSIC]: {
    [OptionKey.DURATION]:
      "Used only when the music model picked in Chatly supports a length. The default, Auto, doesn't.",
  },
};

const NUMERIC_KEYS = new Set<OptionKey>([OptionKey.COUNT, OptionKey.DURATION]);

const fromIndexOptions = (list: IndexOption[] | undefined) =>
  list && list.length > 0 ? list.map((option) => ({ value: option.id, title: option.title })) : undefined;

const fromSeconds = (list: number[] | undefined) =>
  list && list.length > 0
    ? list.map((seconds) => ({ value: String(seconds), title: formatSeconds(seconds) }))
    : undefined;

export const formatSeconds = (seconds: number) => {
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const minuteLabel = `${minutes} minute${minutes === 1 ? "" : "s"}`;
  return rest === 0 ? minuteLabel : `${minuteLabel} ${rest} seconds`;
};

type IndexOptionLists = Omit<IntegrationIndex["options"], "modes">;

/** The app's option lists, or null while it has shared none yet (on its very first launch it may share only modes). */
export const getIndexOptionLists = (index: IntegrationIndex | null): IndexOptionLists | null => {
  if (!index) return null;
  const { image, video, music, docs, slides, graphs, research, explainerVideo, ads } = index.options;
  const lists: IndexOptionLists = { image, video, music, docs, slides, graphs, research, explainerVideo, ads };
  return Object.values(lists).some((list) => list !== undefined) ? lists : null;
};

const getSlideCounts = (maxCount: number | undefined) =>
  maxCount ? toSlideCountChoices([...SLIDE_COUNTS.filter((count) => count < maxCount), maxCount]) : undefined;

/** The app's list for one option of a feature; undefined when the app doesn't offer that option. */
const getIndexChoices = (feature: Feature, key: OptionKey, lists: IndexOptionLists): OptionChoice[] | undefined => {
  switch (feature) {
    case Feature.IMAGE:
      if (key === OptionKey.MODEL) return fromIndexOptions(lists.image?.models);
      if (key === OptionKey.ASPECT_RATIO) return fromIndexOptions(lists.image?.aspectRatios);
      return undefined;
    case Feature.VIDEO:
      if (key === OptionKey.MODEL) return fromIndexOptions(lists.video?.models);
      if (key === OptionKey.ASPECT_RATIO) return fromIndexOptions(lists.video?.aspectRatios);
      if (key === OptionKey.DURATION) return fromSeconds(lists.video?.durations);
      return undefined;
    case Feature.MUSIC:
      if (key === OptionKey.STYLE) return fromIndexOptions(lists.music?.styles);
      if (key === OptionKey.DURATION) return fromSeconds(lists.music?.durations);
      return undefined;
    case Feature.DOCS:
      return key === OptionKey.DOC_TYPE ? fromIndexOptions(lists.docs?.docTypes) : undefined;
    case Feature.SLIDES:
      if (key === OptionKey.STYLE) return fromIndexOptions(lists.slides?.styles);
      if (key === OptionKey.COUNT) return getSlideCounts(lists.slides?.maxCount);
      return undefined;
    case Feature.GRAPHS:
      return key === OptionKey.CHART_TYPE ? fromIndexOptions(lists.graphs?.chartTypes) : undefined;
    case Feature.RESEARCH:
      return key === OptionKey.DEPTH ? fromIndexOptions(lists.research?.depths) : undefined;
    case Feature.EXPLAINER_VIDEO:
      return key === OptionKey.ASPECT_RATIO ? fromIndexOptions(lists.explainerVideo?.aspectRatios) : undefined;
    case Feature.ADS:
      return key === OptionKey.ASPECT_RATIO ? fromIndexOptions(lists.ads?.aspectRatios) : undefined;
    default:
      return undefined;
  }
};

/**
 * Form fields for a feature. Once the app shares option lists, only the options it lists get a
 * picker; before that, the built-in lists stand in.
 */
export const getFeatureOptionFields = (feature: Feature, index: IntegrationIndex | null): FeatureOptionField[] => {
  const lists = getIndexOptionLists(index);
  return FEATURES[feature].optionKeys.flatMap((key) => {
    const list = lists ? getIndexChoices(feature, key, lists) : DEFAULT_OPTIONS[feature]?.[key];
    if (!list || list.length === 0) return [];
    const info = OPTION_INFO[feature]?.[key];
    return [{ key, title: OPTION_TITLES[key], choices: list, isNumeric: NUMERIC_KEYS.has(key), info }];
  });
};

export const getModeChoices = (index: IntegrationIndex | null): OptionChoice[] => {
  const fromIndex = index?.options.modes?.filter((option) => (Object.values(Mode) as string[]).includes(option.id));
  if (fromIndex && fromIndex.length > 0) return fromIndex.map((option) => ({ value: option.id, title: option.title }));
  return FALLBACK_MODES.map((mode) => ({ value: mode, title: MODE_TITLES[mode] }));
};

/**
 * Turns raw string values (form or arguments) into link options for a feature, dropping empty
 * values and keys the feature doesn't take. Labels describe the options in fallback prompts.
 */
export const normalizeOptions = (
  feature: Feature,
  values: Record<string, string | undefined>,
  fields: FeatureOptionField[],
) => {
  const options: Record<string, string | number> = {};
  const labels: string[] = [];
  for (const key of FEATURES[feature].optionKeys) {
    const raw = values[key]?.trim();
    if (!raw) continue;
    const isNumeric = NUMERIC_KEYS.has(key);
    const parsed = isNumeric ? Number.parseInt(raw, 10) : raw;
    if (isNumeric && (!Number.isFinite(parsed) || (parsed as number) <= 0)) continue;
    options[key] = parsed;
    const choiceTitle = fields
      .find((field) => field.key === key)
      ?.choices.find((choice) => choice.value === raw)?.title;
    labels.push(describeOption(key, raw, choiceTitle));
  }
  return { options, labels };
};

const describeOption = (key: OptionKey, raw: string, choiceTitle: string | undefined) => {
  switch (key) {
    case OptionKey.COUNT:
      return `${raw} slides`;
    case OptionKey.DURATION:
      return formatSeconds(Number.parseInt(raw, 10));
    case OptionKey.ASPECT_RATIO:
      return `${raw} aspect ratio`;
    default:
      return `${OPTION_TITLES[key].toLowerCase()}: ${choiceTitle ?? raw}`;
  }
};
