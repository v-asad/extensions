import { z } from "zod";

/**
 * Types and limits from CONTRACT.md. Parsing is lenient: an item that fails its schema is
 * dropped instead of failing the whole index, so a newer app never breaks the extension.
 */

export const SCHEMA_VERSION = 1;
export const SOURCE = "raycast";

export const PROMPT_MAX_LENGTH = 10_000;
export const INBOX_PROMPT_MAX_LENGTH = 100_000;
export const MAX_FILES = 20;
export const MAX_FILE_BYTES = 100 * 1024 * 1024;

export enum Feature {
  AGENT = "agent",
  IMAGE = "image",
  VIDEO = "video",
  MUSIC = "music",
  DOCS = "docs",
  SLIDES = "slides",
  SHEETS = "sheets",
  GRAPHS = "graphs",
  RESEARCH = "research",
  WHITEBOARD = "whiteboard",
  SITES = "sites",
  EXPLAINER_VIDEO = "explainer-video",
  RESUME = "resume",
  CONTRACT = "contract",
  TRIP = "trip",
  ADS = "ads",
}

export enum Mode {
  FLASH = "flash",
  THINKING = "thinking",
  PRO = "pro",
  ULTRA = "ultra",
}

export enum Capability {
  CREATE = "create",
  INBOX = "inbox",
  INLINE_ANSWERS = "inline-answers",
  LATEST_ANSWER = "latest-answer",
  MODE = "mode",
  WINDOWS = "windows",
  ARTIFACT_LINKS = "artifact-links",
  PROJECT_LINKS = "project-links",
}

export enum InboxAction {
  NEW = "new",
  CREATE = "create",
  QUICK_ASK = "quick-ask",
  ASK_INLINE = "ask-inline",
}

export enum ArtifactType {
  SLIDES = "slides",
  IMAGE = "image",
  VIDEO = "video",
  MUSIC = "music",
  DOC = "doc",
  SHEET = "sheet",
  GRAPH = "graph",
  SITE = "site",
  WHITEBOARD = "whiteboard",
  RESEARCH = "research",
  OTHER = "other",
}

export enum RunStatus {
  RUNNING = "running",
  NEEDS_INPUT = "needs-input",
  FINISHED = "finished",
  FAILED = "failed",
}

export enum AnswerStatus {
  PENDING = "pending",
  STREAMING = "streaming",
  DONE = "done",
  ERROR = "error",
}

export enum AnswerErrorCode {
  SEND_NOT_ALLOWED = "send-not-allowed",
  CONSENT_DENIED = "consent-denied",
  SIGNED_OUT = "signed-out",
  LIMIT_REACHED = "limit-reached",
  FAILED = "failed",
}

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
const slugId = z.string().regex(/^[A-Za-z0-9._:-]{1,100}$/);
const isoDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)));

const lenientArray = <T extends z.ZodType>(schema: T) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((items) =>
      items.flatMap((item) => {
        const result = schema.safeParse(item);
        return result.success ? [result.data as z.output<T>] : [];
      }),
    );

const optionSchema = z.object({
  id: slugId,
  title: z.string().min(1).max(100),
  description: z.string().max(200).optional(),
});

const optionList = lenientArray(optionSchema).optional().catch(undefined);
const numberList = lenientArray(z.number().int().positive()).optional().catch(undefined);

const chatSchema = z.object({
  id: uuid,
  title: z.string().max(200),
  feature: z.string(),
  projectId: uuid.nullable().catch(null),
  updatedAt: isoDate,
});

const artifactSchema = z.object({
  id: slugId,
  title: z.string().max(200),
  type: z.string(),
  chatId: uuid.nullable().catch(null),
  thumbnailUrl: z.string().startsWith("https://").nullable().catch(null),
  createdAt: isoDate,
});

const projectSchema = z.object({
  id: uuid,
  title: z.string().max(200),
  chatCount: z.number().int().nonnegative().catch(0),
  updatedAt: isoDate,
});

const runSchema = z.object({
  chatId: uuid,
  title: z.string().max(200),
  feature: z.string(),
  status: z.enum(RunStatus),
  startedAt: isoDate,
  finishedAt: isoDate.nullable().catch(null),
});

const skillSchema = z.object({
  id: slugId,
  name: z.string().min(1).max(100),
  description: z.string().max(300).catch(""),
});

const savedPromptSchema = z.object({
  id: slugId,
  title: z.string().min(1).max(200),
  prompt: z.string().max(PROMPT_MAX_LENGTH),
});

const optionsSchema = z
  .object({
    modes: optionList,
    image: z.object({ models: optionList, aspectRatios: optionList }).partial().catch({}),
    video: z.object({ models: optionList, aspectRatios: optionList, durations: numberList }).partial().catch({}),
    music: z.object({ styles: optionList, durations: numberList }).partial().catch({}),
    docs: z.object({ docTypes: optionList }).partial().catch({}),
    slides: z
      .object({ styles: optionList, maxCount: z.number().int().positive().optional().catch(undefined) })
      .partial()
      .catch({}),
    graphs: z.object({ chartTypes: optionList }).partial().catch({}),
    research: z.object({ depths: optionList }).partial().catch({}),
    explainerVideo: z.object({ aspectRatios: optionList }).partial().catch({}),
    ads: z.object({ aspectRatios: optionList }).partial().catch({}),
  })
  .partial()
  .catch({});

export const indexSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  updatedAt: isoDate.catch(new Date(0).toISOString()),
  app: z
    .object({
      version: z.string().max(50).catch("unknown"),
      platform: z.string().catch("unknown"),
      pid: z.number().int().positive().nullable().catch(null),
    })
    .catch({ version: "unknown", platform: "unknown", pid: null }),
  capabilities: lenientArray(z.string()),
  createFeatures: lenientArray(z.string()),
  status: z
    .object({
      signedIn: z.boolean().catch(false),
      launcherAccess: z.boolean().catch(false),
      allowSend: z.boolean().catch(false),
    })
    .catch({ signedIn: false, launcherAccess: false, allowSend: false }),
  options: optionsSchema.optional().transform((value) => value ?? {}),
  chats: lenientArray(chatSchema),
  artifacts: lenientArray(artifactSchema),
  projects: lenientArray(projectSchema),
  runs: lenientArray(runSchema),
  skills: lenientArray(skillSchema),
  prompts: lenientArray(savedPromptSchema),
});

export const answerSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: z.string(),
  chatId: uuid.nullable().catch(null),
  status: z.enum(AnswerStatus),
  mode: z.string().nullable().catch(null),
  text: z.string().catch(""),
  errorCode: z.string().nullable().catch(null),
  updatedAt: isoDate.catch(new Date(0).toISOString()),
});

export type IntegrationIndex = z.output<typeof indexSchema>;
export type IndexChat = IntegrationIndex["chats"][number];
export type IndexArtifact = IntegrationIndex["artifacts"][number];
export type IndexProject = IntegrationIndex["projects"][number];
export type IndexRun = IntegrationIndex["runs"][number];
export type IndexSkill = IntegrationIndex["skills"][number];
export type IndexPrompt = IntegrationIndex["prompts"][number];
export type IndexOption = z.output<typeof optionSchema>;
export type Answer = z.output<typeof answerSchema>;

export type OptionValue = string | number;

export interface InboxRequest {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  createdAt: string;
  source: string;
  action: InboxAction;
  feature?: Feature;
  prompt: string;
  submit: boolean;
  mode?: Mode;
  window?: "new" | "current";
  projectId?: string;
  options?: Record<string, OptionValue>;
  files?: string[];
  answerId?: string;
}

/** Returns null for anything that isn't a version-1 index; callers then assume no capabilities. */
export const parseIndex = (raw: unknown): IntegrationIndex | null => {
  const result = indexSchema.safeParse(raw);
  return result.success ? result.data : null;
};

export const parseAnswer = (raw: unknown): Answer | null => {
  const result = answerSchema.safeParse(raw);
  return result.success ? result.data : null;
};

export const isFeature = (value: unknown): value is Feature =>
  typeof value === "string" && (Object.values(Feature) as string[]).includes(value);

export const isMode = (value: unknown): value is Mode =>
  typeof value === "string" && (Object.values(Mode) as string[]).includes(value);

export const isUuid = (value: string) => uuid.safeParse(value).success;
