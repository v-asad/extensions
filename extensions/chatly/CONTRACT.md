# Chatly desktop app ↔ launcher contract

Version 1. This is what the Chatly desktop app implements so launchers (this Raycast
extension first, but also Alfred, Shortcuts and scripts) can start work in Chatly and
read back a small amount of state. It has two parts:

1. **`chatly://` links**, opened by the launcher, validated by the app.
2. **JSON files** under `<userData>/integrations/`, where `<userData>` is Electron's
   `app.getPath('userData')`:
   - macOS: `~/Library/Application Support/Chatly`
   - Windows: `%APPDATA%\Chatly`

```text
<userData>/integrations/
├── index.json            app → launcher   capabilities, status, option lists, (opt-in) recents
├── inbox/<uuid>.json     launcher → app   rich requests (long text, files, options)
└── answers/
    ├── <uuid>.json       app → launcher   streamed inline answer for one request
    └── latest.json       app → launcher   (opt-in) the last finished assistant reply
```

Nothing here talks to Chatly's servers on the launcher's behalf. Every network call still
happens inside the signed-in app, with the user's plan, limits and permissions.

## 0. General rules

- Everything in "Existing links" in the desktop app's `deep-links.md` stays as it is.
  This contract only **adds** parameters and hosts.
- Hosts are lowercase. Parameters are URL-encoded query parameters. Unknown parameters
  are ignored.
- **Format errors reject the whole link** (same as today): a parameter that is too long,
  has the wrong format or an unknown enum value for a fixed set (`mode`, `submit`,
  `window`, `feature`).
- **Option values the app no longer offers are dropped, not fatal**: an option such as
  `model=old-model` that passes the format check but isn't in the app's current list is
  ignored and the rest of the link runs. Launchers may cache an older option list.
- Links that arrive while the app is starting, signed out, or not ready are queued and run
  once the app is ready and the user has signed in (same as today).
- **Sending** (`submit=true`) still needs **Let other apps send messages** (Settings >
  Preferences > Desktop app). When it is off, the prompt is filled and focused and the
  user sends it.
- **Launcher consent**: the first `create`, `inbox` or `new` request carrying a `source`
  the app hasn't seen asks once: "Allow Raycast to start chats in Chatly?" (using the
  source's display name, see `SOURCE_NAMES` below). Allow is stored per source and
  revocable in Settings. Deny drops the request (and, for inline answers, writes an
  answer with `errorCode: 'consent-denied'`). Requests without `source` behave as today.
- Every file the app writes is written **atomically** (write `<name>.tmp` in the same
  folder, then rename), UTF-8, no BOM. Folders are created by the app at startup with mode
  `0700` and files with mode `0600` (POSIX only; on Windows `%APPDATA%` is already
  per-user).
- Timestamps are ISO 8601 UTC strings (`new Date().toISOString()`).

## 1. Shared types

```ts
import { z } from 'zod';

export const SCHEMA_VERSION = 1;

export const PROMPT_MAX_LENGTH = 10_000; // links (unchanged)
export const INBOX_PROMPT_MAX_LENGTH = 100_000; // inbox requests
export const INBOX_FILE_MAX_BYTES = 1_048_576; // size of the request JSON itself
export const INBOX_MAX_AGE_MS = 5 * 60 * 1000; // older requests are discarded
export const MAX_FILES = 20; // same as Open With
export const MAX_FILE_BYTES = 100 * 1024 * 1024; // same as Open With
export const TITLE_MAX_LENGTH = 200;

export const uuid = z.string().uuid();
/** Ids of things the app owns that aren't UUIDs (skills, artifacts, option ids). */
export const slugId = z.string().regex(/^[A-Za-z0-9._:-]{1,100}$/);

export enum Feature {
  AGENT = 'agent',
  IMAGE = 'image',
  VIDEO = 'video',
  MUSIC = 'music',
  DOCS = 'docs',
  SLIDES = 'slides',
  SHEETS = 'sheets',
  GRAPHS = 'graphs',
  RESEARCH = 'research',
  WHITEBOARD = 'whiteboard',
  SITES = 'sites',
  EXPLAINER_VIDEO = 'explainer-video',
  RESUME = 'resume',
  CONTRACT = 'contract',
  TRIP = 'trip',
  ADS = 'ads',
}

export enum Mode {
  FLASH = 'flash',
  THINKING = 'thinking',
  PRO = 'pro',
  ULTRA = 'ultra',
}

export enum WindowTarget {
  CURRENT = 'current', // default: the focused main window (today's behaviour)
  NEW = 'new', // a new main window
}

export enum Capability {
  /** `chatly://create/<feature>`; supported features are in `index.createFeatures`. */
  CREATE = 'create',
  /** `chatly://inbox/<uuid>` with actions `new`, `create`, `quick-ask`. */
  INBOX = 'inbox',
  /** Inbox action `ask-inline` and `answers/<uuid>.json`. */
  INLINE_ANSWERS = 'inline-answers',
  /** `answers/latest.json` (only written while `status.launcherAccess` is on). */
  LATEST_ANSWER = 'latest-answer',
  /** `mode` on `chatly://new` and `chatly://create/agent`. */
  MODE = 'mode',
  /** `window=new` on `new`, `create`, `chat/<id>`, `artifact/<id>`, `project/<id>`. */
  WINDOWS = 'windows',
  /** `chatly://artifact/<id>`. */
  ARTIFACT_LINKS = 'artifact-links',
  /** `chatly://project/<uuid>` and `projectId` on `new` / `create/agent`. */
  PROJECT_LINKS = 'project-links',
}

/** Shown in the consent prompt. Unknown sources use the raw `source` value. */
export const SOURCE_NAMES: Record<string, string> = { raycast: 'Raycast' };
export const source = z.string().regex(/^[a-z0-9-]{1,50}$/);
```

## 2. Links

All new parameters below are optional unless marked required.

### 2.1 `chatly://new` (extended)

| Param       | Type / limit                    | Capability      | Effect                                     |
| ----------- | ------------------------------- | --------------- | ------------------------------------------ |
| `prompt`    | text ≤ 10,000                   | (existing)      | Fills the composer.                        |
| `submit`    | `true` \| `false`               | (existing)      | Sends, if sending is allowed.              |
| `mode`      | `Mode`                          | `mode`          | Selects the agent mode for this chat.      |
| `window`    | `WindowTarget`                  | `windows`       | Opens in a new window when `new`.          |
| `projectId` | UUID                            | `project-links` | Starts the chat inside that project.       |
| `source`    | `source`                        | —               | Identifies the launcher (consent).         |

### 2.2 `chatly://chat/<uuid>` (extended)

Adds `window` (capability `windows`).

### 2.3 `chatly://create/<feature>` (new, capability `create`)

Opens the feature's dashboard (table below), selects the options and fills its prompt box
through the feature's store, then sends it when `submit=true` and sending is allowed.
`<feature>` must be a `Feature` the app lists in `index.createFeatures`; any other value
rejects the link.

Common params: `prompt` (≤ 10,000), `submit`, `window`, `source`.

| Feature           | Dashboard          | Extra params (all optional)                                                                       |
| ----------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| `agent`           | `/agent/chat`      | `mode` (`Mode`), `skill` (`slugId`, a skill from `index.skills`), `projectId` (UUID)              |
| `image`           | `/agent/image`     | `model` (`slugId`), `aspectRatio` (`slugId`)                                                      |
| `video`           | `/agent/video`     | `model` (`slugId`), `aspectRatio` (`slugId`), `duration` (int seconds 1–600)                      |
| `music`           | `/agent/music`     | `style` (`slugId`), `duration` (int seconds 1–600)                                                |
| `docs`            | `/agent/docs`      | `docType` (`slugId`)                                                                              |
| `slides`          | `/agent/slides`    | `count` (int 1–50), `style` (`slugId`)                                                            |
| `sheets`          | `/agent/sheets`    | —                                                                                                 |
| `graphs`          | `/agent/graphs`    | `chartType` (`slugId`)                                                                            |
| `research`        | `/agent/research`  | `depth` (`slugId`)                                                                                |
| `whiteboard`      | `/agent/whiteboard`| —                                                                                                 |
| `sites`           | `/sites`           | —                                                                                                 |
| `explainer-video` | app decides        | `aspectRatio` (`slugId`)                                                                          |
| `resume`          | app decides        | —                                                                                                 |
| `contract`        | app decides        | —                                                                                                 |
| `trip`            | app decides        | —                                                                                                 |
| `ads`             | app decides        | `aspectRatio` (`slugId`)                                                                          |

`slugId` option values must be one of the ids in the matching `index.options` list; values
that aren't are dropped (rule in §0). Integers outside their range reject the link.

```ts
export const createLinkParams = z.object({
  prompt: z.string().trim().max(PROMPT_MAX_LENGTH).optional(),
  submit: z.enum(['true', 'false']).optional(),
  window: z.nativeEnum(WindowTarget).optional(),
  source: source.optional(),
  mode: z.nativeEnum(Mode).optional(),
  skill: slugId.optional(),
  projectId: uuid.optional(),
  model: slugId.optional(),
  aspectRatio: slugId.optional(),
  duration: z.coerce.number().int().min(1).max(600).optional(),
  style: slugId.optional(),
  docType: slugId.optional(),
  count: z.coerce.number().int().min(1).max(50).optional(),
  chartType: slugId.optional(),
  depth: slugId.optional(),
});
```

Params that don't belong to the link's feature are ignored.

### 2.4 `chatly://inbox/<uuid>` (new, capability `inbox`)

Runs the request in `<userData>/integrations/inbox/<uuid>.json` (§3). The app:

1. Rejects the link if `<uuid>` isn't a UUID.
2. Reads the file only from its own inbox folder (resolve and check the real path stays
   inside it), then **deletes it whether or not it is valid**.
3. Rejects it if it is larger than `INBOX_FILE_MAX_BYTES`, fails the schema, its `id`
   differs from the file name, or `createdAt` is older than `INBOX_MAX_AGE_MS` or more than
   one minute in the future.
4. Runs it like the matching link, with the same consent and sending rules.

### 2.5 `chatly://artifact/<id>` (new, capability `artifact-links`)

`<id>` is a `slugId` from `index.artifacts`. Opens the artifact in the app (its viewer or
the chat that made it). Params: `window`.

### 2.6 `chatly://project/<uuid>` (new, capability `project-links`)

Opens the project. Params: `window`.

### 2.7 `chatly://quick-ask` and `chatly://open?path=` (unchanged)

## 3. Inbox request — `integrations/inbox/<uuid>.json`

Written by the launcher (atomically: `<uuid>.json.tmp`, then rename), then the launcher
opens `chatly://inbox/<uuid>`. The launcher creates `inbox/` if it is missing.

```ts
export enum InboxAction {
  NEW = 'new', // like chatly://new
  CREATE = 'create', // like chatly://create/<feature>
  QUICK_ASK = 'quick-ask', // like chatly://quick-ask (never sends)
  ASK_INLINE = 'ask-inline', // run in the background, stream to answers/<answerId>.json
}

export const inboxRequest = z
  .object({
    schemaVersion: z.literal(1),
    id: uuid, // must equal the file name
    createdAt: z.string().datetime(),
    source: source,
    action: z.nativeEnum(InboxAction),
    feature: z.nativeEnum(Feature).optional(), // required when action = 'create'
    prompt: z.string().trim().max(INBOX_PROMPT_MAX_LENGTH),
    submit: z.boolean().default(false),
    mode: z.nativeEnum(Mode).optional(),
    window: z.nativeEnum(WindowTarget).optional(),
    projectId: uuid.optional(),
    /** Same keys and limits as the create link params for `feature` (§2.3). */
    options: z.record(z.string().max(50), z.union([z.string().max(100), z.number()])).optional(),
    /** Absolute paths. Same rules as Open With: ≤ 20, ≤ 100 MB each, no folders. */
    files: z.array(z.string().min(1).max(4096)).max(MAX_FILES).optional(),
    /** Required when action = 'ask-inline'. */
    answerId: uuid.optional(),
  })
  .refine((r) => r.action !== InboxAction.CREATE || r.feature !== undefined)
  .refine((r) => r.action !== InboxAction.ASK_INLINE || r.answerId !== undefined);
```

- `files` go through the same code path as Open With (`src/main/file-open`): missing
  files, folders and files over the size limit are skipped, the composer runs its usual
  type checks. Paths are never followed outside what the user picked; the app only reads
  them because a local process (the launcher) wrote the request.
- `options` keys that the feature doesn't take are ignored; values follow §0.
- `quick-ask` ignores `submit`, `feature`, `options` and `files`.
- `ask-inline` (capability `inline-answers`): the app does **not** show or focus a window.
  It starts a normal agent chat (so it appears in history) with `prompt`, `mode`,
  `projectId` and `files`, sends it (needs **Let other apps send messages**; otherwise it
  writes an answer with `errorCode: 'send-not-allowed'`) and mirrors the reply into
  `answers/<answerId>.json` (§5). `submit` is implied.

## 4. Index — `integrations/index.json`

Written by the app on startup, on sign-in/sign-out, when a setting below changes, and
(debounced, at most every 5 s) when any listed data changes. Always present while the app
has run once; the personal lists are filled **only** while **Let launcher apps see my
recent chats** (Settings > Preferences > Desktop app, off by default) is on and the user is
signed in. Otherwise they are empty arrays. Titles, ids, types, timestamps and thumbnail
URLs only: never message bodies, prompts typed by the user (except saved prompts the user
made), tokens or emails. Size ≤ 2 MB.

```ts
export const option = z.object({
  id: slugId,
  title: z.string().max(100),
  description: z.string().max(200).optional(),
});

export enum ArtifactType {
  SLIDES = 'slides',
  IMAGE = 'image',
  VIDEO = 'video',
  MUSIC = 'music',
  DOC = 'doc',
  SHEET = 'sheet',
  GRAPH = 'graph',
  SITE = 'site',
  WHITEBOARD = 'whiteboard',
  RESEARCH = 'research',
  OTHER = 'other',
}

export enum RunStatus {
  RUNNING = 'running',
  NEEDS_INPUT = 'needs-input', // waiting on an approval or clarification
  FINISHED = 'finished',
  FAILED = 'failed',
}

export const integrationIndex = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string().datetime(),
  app: z.object({
    version: z.string().max(50),
    platform: z.enum(['darwin', 'win32', 'linux']),
    /** Main process pid; launchers check `process.kill(pid, 0)` to see if it is running. */
    pid: z.number().int().positive(),
  }),
  capabilities: z.array(z.nativeEnum(Capability)),
  createFeatures: z.array(z.nativeEnum(Feature)),
  status: z.object({
    signedIn: z.boolean(),
    /** "Let launcher apps see my recent chats". */
    launcherAccess: z.boolean(),
    /** "Let other apps send messages". */
    allowSend: z.boolean(),
  }),
  /** Current option lists (from Remote Config). Missing keys = feature has no such option. */
  options: z.object({
    modes: z.array(option.extend({ id: z.nativeEnum(Mode) })),
    image: z.object({ models: z.array(option), aspectRatios: z.array(option) }).partial(),
    video: z
      .object({ models: z.array(option), aspectRatios: z.array(option), durations: z.array(z.number().int()) })
      .partial(),
    music: z.object({ styles: z.array(option), durations: z.array(z.number().int()) }).partial(),
    docs: z.object({ docTypes: z.array(option) }).partial(),
    slides: z.object({ styles: z.array(option), maxCount: z.number().int() }).partial(),
    graphs: z.object({ chartTypes: z.array(option) }).partial(),
    research: z.object({ depths: z.array(option) }).partial(),
    explainerVideo: z.object({ aspectRatios: z.array(option) }).partial(),
    ads: z.object({ aspectRatios: z.array(option) }).partial(),
  }).partial(),

  // Personal lists: empty unless signedIn && launcherAccess. Newest first.
  chats: z
    .array(
      z.object({
        id: uuid,
        title: z.string().max(TITLE_MAX_LENGTH),
        feature: z.nativeEnum(Feature),
        projectId: uuid.nullable(),
        updatedAt: z.string().datetime(),
      }),
    )
    .max(200),
  artifacts: z
    .array(
      z.object({
        id: slugId,
        title: z.string().max(TITLE_MAX_LENGTH),
        type: z.nativeEnum(ArtifactType),
        chatId: uuid.nullable(),
        /** https only; the launcher loads it directly. */
        thumbnailUrl: z.string().url().startsWith('https://').nullable(),
        createdAt: z.string().datetime(),
      }),
    )
    .max(200),
  projects: z
    .array(
      z.object({
        id: uuid,
        title: z.string().max(TITLE_MAX_LENGTH),
        chatCount: z.number().int().nonnegative(),
        updatedAt: z.string().datetime(),
      }),
    )
    .max(100),
  /** Agent runs from the last 24 hours plus any still running or needing input. */
  runs: z
    .array(
      z.object({
        chatId: uuid,
        title: z.string().max(TITLE_MAX_LENGTH),
        feature: z.nativeEnum(Feature),
        status: z.nativeEnum(RunStatus),
        startedAt: z.string().datetime(),
        finishedAt: z.string().datetime().nullable(),
      }),
    )
    .max(50),
  skills: z
    .array(z.object({ id: slugId, name: z.string().max(100), description: z.string().max(300) }))
    .max(200),
  /** The user's saved prompts from the prompt library. */
  prompts: z
    .array(z.object({ id: slugId, title: z.string().max(TITLE_MAX_LENGTH), prompt: z.string().max(PROMPT_MAX_LENGTH) }))
    .max(200),
});
```

On sign-out, or when **Let launcher apps see my recent chats** is turned off, the app
rewrites the index with empty personal lists and deletes `answers/latest.json`.

**Feature detection (launcher side).** No `index.json`, unreadable JSON, or a
`schemaVersion` other than 1 ⇒ assume no capabilities and use only the existing links.
Launchers ignore unknown capabilities, features and extra fields, so the app can add
them without a version bump. A breaking change bumps `schemaVersion`.

## 5. Answers — `integrations/answers/*.json`

```ts
export enum AnswerStatus {
  PENDING = 'pending', // request accepted, nothing streamed yet
  STREAMING = 'streaming',
  DONE = 'done',
  ERROR = 'error',
}

export enum AnswerErrorCode {
  SEND_NOT_ALLOWED = 'send-not-allowed',
  CONSENT_DENIED = 'consent-denied',
  SIGNED_OUT = 'signed-out',
  LIMIT_REACHED = 'limit-reached', // plan or credit limit
  FAILED = 'failed',
}

export const answer = z.object({
  schemaVersion: z.literal(1),
  id: uuid, // answerId, or the chat's last message id for latest.json
  chatId: uuid.nullable(), // null until the chat exists
  status: z.nativeEnum(AnswerStatus),
  mode: z.nativeEnum(Mode).nullable(),
  /** Markdown of the reply so far (full text, not a delta). */
  text: z.string(),
  errorCode: z.nativeEnum(AnswerErrorCode).nullable(),
  updatedAt: z.string().datetime(),
});
```

- **`answers/<answerId>.json`** (capability `inline-answers`): the app writes it with
  `status: 'pending'` as soon as it accepts the `ask-inline` request, then rewrites it
  atomically while streaming (at most every 250 ms) and once more with `done` or `error`.
  The launcher polls it, and deletes it after reading a `done` or `error` state. The app
  deletes answer files older than one hour on startup.
- **`answers/latest.json`** (capability `latest-answer`): the last finished assistant
  reply in any chat (`status: 'done'`), rewritten each time a reply finishes. Written only
  while signed in with **Let launcher apps see my recent chats** on; deleted otherwise.
  This is the only file that carries a message body outside inline answers, and only one.

## 6. Web fallback (not desktop work, listed for completeness)

When the desktop app isn't installed, launchers open `https://chatly.ai<dashboard>?prompt=<text>`
(dashboards from §2.3; `/agent/chat` for `new` and features with no dashboard). Web
dashboards read `?prompt=` once, fill the prompt box and remove it from the URL.

## Changes

- 2026-11-27: The "app decides" dashboards in §2.3 have routes in the app and on the web, so use them: `explainer-video` → `/agent/explainer-video`, `resume` → `/agent/ai-resume-maker`, `contract` → `/agent/contract`, `trip` → `/agent/trip`, `ads` → `/agent/ai-ads`. Reason: the extension's web fallback opens these routes, so both sides should agree.
- 2026-11-27: The web fallback base URL is `https://chatlyai.app` (production web app; `chatly.ai` only redirects there), and the download link is `https://chatlyai.app/download-app`. Reason: link straight to the real host instead of through a redirect.
- 2026-11-27: `projects[].chatCount` is removed from `index.json`; project entries carry only `id`, `title` and `updatedAt`. Reason: no Chatly API returns a per-project chat count, and counting the loaded recents would be wrong, so the app would only ever have written `0`.
- 2026-11-27: `index.options` lists only what the app can apply. There are no `graphs`, `ads` or `slides.styles` lists (the app ignores `chartType`, the ads `aspectRatio` and the slides `style`); `slides.maxCount` is 12 and the slides dashboard picks the range that holds `count` (3 to 12; the link still accepts 1 to 50); `music.durations` apply only when the music model selected in the app supports a length (the default, Auto, has none); on the app's very first launch `options` may hold only `modes`. Option ids: image and video models are numeric style ids, aspect ratios look like `16:9`, music styles are kebab-case names, research depths are `standard`, `deep` and `ultradeep`, doc types are `markdown` and `canvas`, and `skill` takes the slug in `index.skills[].id`. Reason: launchers should offer only values the app accepts.
- 2026-11-27: Runs the app knows only from the server carry their last update as both `startedAt` and `finishedAt`, and a finished or failed run leaves `runs` once the user has viewed its chat in a focused window (the same list as the app's Runs panel). Reason: no API returns a run's start time, and the list follows the app's unseen-runs inbox.
